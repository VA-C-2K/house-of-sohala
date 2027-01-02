import { Op, type Transaction, UniqueConstraintError } from "@sohala/db";
import {
	apiError,
	basicLimits,
	type ErrorCode,
	importSchema,
	leadChannels,
	listingSchema,
	shopBookingSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { addDays, indiaDay } from "../services/availability";
import { importRows } from "../services/import";
import { findLeads, toLenderLead } from "../services/lead";
import { saveListing } from "../services/listing";
import { planOn } from "../services/plan";
import { saveShopBooking } from "../services/register";
import type { AppEnv } from "../types";
import { readJson } from "./change";
import { toDraft } from "./listing";

const exportPage = 100;

export async function importListings(c: Context<AppEnv>) {
	const body = importSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, member } = c.var;
	const lender = await db.Lender.findByPk(member.lenderId, {
		rejectOnEmpty: true,
	});
	const rows = body.data.rows.map((row) => ({
		...toDraft(row),
		isPrivate: true,
		status: "live",
		photos: [],
	}));
	const add = async (
		item: z.output<typeof listingSchema>,
		transaction: Transaction,
	): Promise<ErrorCode | null> => {
		const { category } = item;
		const kind =
			category === "clothes" || category === "jewellery" ? "shop" : category;
		if (kind !== lender.kind) return "wrong_kind";
		const where = { lenderId: lender.id };
		if (
			planOn(lender) === "basic" &&
			(await db.Listing.count({ where, transaction })) >= basicLimits.items
		) {
			return "plan_item_limit";
		}
		try {
			await saveListing(db, null, lender.id, item, transaction);
		} catch (error) {
			if (error instanceof UniqueConstraintError) return "code_taken";
			throw error;
		}
		return null;
	};
	return c.json(
		await importRows(db, { ...body.data, rows }, listingSchema, add),
	);
}

export async function importBookings(c: Context<AppEnv>) {
	const body = importSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, member, user } = c.var;
	const add = async (
		booking: z.output<typeof shopBookingSchema>,
		transaction: Transaction,
	) => {
		const last =
			booking.jobs
				.map(({ date }) => date)
				.sort()
				.at(-1) ??
			booking.backOn ??
			addDays(booking.date, booking.days - 1);
		if (last < indiaDay()) return "past_date";
		const saved = await saveShopBooking(
			db,
			member.lenderId,
			user.id,
			null,
			booking,
			transaction,
		);
		return typeof saved === "string" ? saved : null;
	};
	return c.json(await importRows(db, body.data, shopBookingSchema, add));
}

export async function exportBookings(c: Context<AppEnv>) {
	const { db, member } = c.var;
	const asked = Number(c.req.query("before"));
	const before = Number.isSafeInteger(asked) && asked > 0 ? asked : null;
	const found = await db.Lead.findAll({
		attributes: ["id"],
		where: {
			lenderId: member.lenderId,
			bookedAt: { [Op.ne]: null },
			...(before && { id: { [Op.lt]: before } }),
		},
		order: [["id", "DESC"]],
		limit: exportPage,
		raw: true,
	});
	const ids = found.map(({ id }) => id);
	const where = {
		id: ids,
		lenderId: member.lenderId,
		channel: [...leadChannels],
	};
	const bookings = ids.length > 0 ? await findLeads(db, where, ids.length) : [];
	return c.json({
		bookings: bookings.map(toLenderLead),
		next: ids.length === exportPage ? (ids.at(-1) ?? null) : null,
	});
}
