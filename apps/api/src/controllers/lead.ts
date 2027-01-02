import {
	answerSchema,
	apiError,
	type ContactResult,
	type CustomerLead,
	cancelConfirmSchema,
	cancelSchema,
	contactSchema,
	dateChangeSchema,
	enquirySchema,
	idSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { indiaDay, isArtistBusy } from "../services/availability";
import { findShownItems, findShownLender } from "../services/catalog";
import {
	cancelEnquiry,
	contact,
	findLeads,
	isPiece,
	pickSize,
	sendEnquiry,
	toCustomerLead,
} from "../services/lead";
import { andTell, notifyLead, notifyLender } from "../services/notify";
import { askCancel, askDateChange, confirmCancel } from "../services/request";
import { answerBooked } from "../services/review";
import type { AppEnv } from "../types";
import { readCancel } from "./cancellation";
import { change, readJson } from "./change";

const replyLead = (c: Context<AppEnv>) => async (_: unknown, id: number) => {
	const where = { id, customerId: c.var.user.id };
	const [lead] = await findLeads(c.var.db, where);
	return c.json<CustomerLead>(toCustomerLead(lead as NonNullable<typeof lead>));
};

async function readVisit<T extends z.ZodType<{ date: string }>>(
	c: Context<AppEnv>,
	schema: T,
) {
	const body = schema.safeParse(await c.req.json().catch(() => null));
	if (!body.success) {
		return { error: apiError("invalid", z.prettifyError(body.error)) };
	}
	if (body.data.date < indiaDay()) return { error: apiError("past_date") };
	if (!c.var.user.phone) return { error: apiError("phone_required") };
	return { data: body.data };
}

export async function createContact(c: Context<AppEnv>) {
	const { data, error } = await readVisit(c, contactSchema);
	if (!data) return c.json(error, 400);
	const { db, user } = c.var;
	const lender = await findShownLender(db, data.lenderId);
	if (!lender) return c.json(apiError("business_not_found"), 404);

	let choice = null;
	if (data.listingId) {
		const [listing] = await findShownItems(db, [data.listingId]);
		if (listing?.lenderId !== lender.id) {
			return c.json(apiError("item_not_found"), 404);
		}
		const size = pickSize(listing, data.size);
		if (size === undefined) {
			return c.json(apiError("size_missing"), 400);
		}
		choice = { listing, size };
	}
	const isShop = lender.kind === "shop";
	const { ref, holdUntil, newLeadId } = await contact(
		db,
		user,
		lender,
		choice,
		{
			...data,
			days: isShop ? data.days : 1,
			time: isShop ? undefined : data.time,
		},
	);
	if (newLeadId) {
		await notifyLead(db, newLeadId, "lender", "lead_new", "New contact");
	}
	return c.json<ContactResult>({
		ref,
		phone: lender.phone,
		whatsapp: lender.whatsapp,
		held: holdUntil !== null,
		holdUntil: holdUntil?.toISOString() ?? null,
	});
}

export async function createEnquiry(c: Context<AppEnv>) {
	const { data, error } = await readVisit(c, enquirySchema);
	if (!data) return c.json(error, 400);
	const { db, user } = c.var;
	const listings = await findShownItems(
		db,
		data.items.map(({ listingId }) => listingId),
	);
	if (!data.time && listings.some((listing) => !isPiece(listing))) {
		return c.json(apiError("time_required"), 400);
	}

	const choices = new Map<string, Parameters<typeof sendEnquiry>[2][number]>();
	const unavailable = [];
	for (const { listingId, size } of data.items) {
		const listing = listings.find(({ id }) => id === listingId);
		const row = listing && pickSize(listing, size);
		if (!listing || row === undefined) {
			const reason = "unavailable" as const;
			unavailable.push({ listingId, size, reason });
		} else {
			choices.set(`${listingId}/${row?.id}`, { listing, size: row });
		}
	}

	const busy = new Set<number>();
	const artists = listings.filter((listing) => !isPiece(listing));
	for (const lenderId of new Set(artists.map(({ lenderId }) => lenderId))) {
		const lender = await findShownLender(db, lenderId);
		const time = data.time as string;
		if (lender && (await isArtistBusy(db, lender, data.date, time))) {
			busy.add(lenderId);
		}
	}

	const result = await sendEnquiry(db, user, [...choices.values()], busy, data);
	result.skipped.push(...unavailable);
	for (const { lenderId, ref } of result.sent) {
		await notifyLender(db, lenderId, {
			type: "enquiry_new",
			body: `New enquiry, answer within 24 hours: ${ref}, ${data.date}`,
			link: `lead/${ref}`,
			values: { ref, date: data.date },
		});
	}
	return c.json(result, result.sent.length > 0 ? 201 : 200);
}

export async function getMyLeads(c: Context<AppEnv>) {
	const leads = await findLeads(c.var.db, { customerId: c.var.user.id });
	return c.json<CustomerLead[]>(leads.map(toCustomerLead));
}

export async function cancelLead(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("leadId"));
	const { db, user } = c.var;
	const result = id.success
		? await andTell(await cancelEnquiry(db, user.id, id.data), () =>
				notifyLead(db, id.data, "lender", "enquiry_cancelled", "Cancelled"),
			)
		: null;
	if (result === null) return c.json(apiError("enquiry_not_found"), 404);
	if (typeof result === "string") return c.json(apiError(result), 409);
	return replyLead(c)(null, result);
}

export async function changeDate(c: Context<AppEnv>) {
	const { db, user } = c.var;
	return change(
		c,
		"leadId",
		dateChangeSchema,
		await readJson(c),
		async (id, { date, time }) =>
			date < indiaDay()
				? ("past_date" as const)
				: andTell(await askDateChange(db, user.id, id, date, time), () =>
						notifyLead(db, id, "lender", "date_change_asked", "New date asked"),
					),
		replyLead(c),
	);
}

export async function requestCancel(c: Context<AppEnv>) {
	const form = await readCancel(c);
	if (!form) return c.json(apiError("proof_invalid"), 400);
	const { db, user } = c.var;
	const side = { customerId: user.id };
	return change(
		c,
		"leadId",
		cancelSchema,
		form.fields,
		async (id, data) =>
			andTell(
				await askCancel(db, user.id, id, side, data, form.saveProof),
				() => notifyLead(db, id, "lender", "cancel_asked", "Cancel asked"),
			),
		replyLead(c),
	);
}

export async function confirmCancelled(c: Context<AppEnv>) {
	const { db, user } = c.var;
	return change(
		c,
		"leadId",
		cancelConfirmSchema,
		await readJson(c),
		(id, { confirms }) => confirmCancel(db, user.id, id, confirms),
		replyLead(c),
	);
}

export async function answerLead(c: Context<AppEnv>) {
	const { db, user } = c.var;
	return change(
		c,
		"leadId",
		answerSchema,
		await readJson(c),
		(id, data) => answerBooked(db, user, id, data),
		replyLead(c),
	);
}
