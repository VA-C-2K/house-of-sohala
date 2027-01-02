import {
	apiError,
	bookingSchema,
	cancelSchema,
	cleaningSchema,
	dateChangeReplySchema,
	jobsSchema,
	type LeadResult,
	type LenderLead,
	leadActionSchema,
	leadChannels,
} from "@sohala/shared";
import type { Context } from "hono";
import { actOnLead, bookLead, editJobs } from "../services/booking";
import { findLeads, toLenderLead } from "../services/lead";
import { andTell, notifyLead } from "../services/notify";
import { isLocked } from "../services/plan";
import { answerDateChange, askCancel, markCleaning } from "../services/request";
import type { AppEnv } from "../types";
import { readCancel } from "./cancellation";
import { change, readJson } from "./change";

export const replyLead =
	(c: Context<AppEnv>, status: 200 | 201 = 200) =>
	async ({ warnings }: { warnings: string[] }, id: number) => {
		const where = {
			id,
			lenderId: c.var.member.lenderId,
			channel: [...leadChannels],
		};
		const [lead] = await findLeads(c.var.db, where);
		return c.json<LeadResult>(
			{ ...toLenderLead(lead as NonNullable<typeof lead>), warnings },
			status,
		);
	};

const actionNotes = {
	accept: ["enquiry_accepted", "Your enquiry was accepted"],
	decline: ["enquiry_declined", "Your enquiry was declined"],
	release: ["hold_released", "The held piece was released"],
	not_booked: null,
} as const;

export async function getLenderLeads(c: Context<AppEnv>) {
	const { lenderId } = c.var.member;
	const leads = await findLeads(c.var.db, { lenderId });
	return c.json<LenderLead[]>(leads.map(toLenderLead));
}

export async function updateLead(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(
		c,
		"leadId",
		leadActionSchema,
		await readJson(c),
		async (id, data) => {
			if (data.action === "accept" && (await isLocked(db, member.lenderId))) {
				return "fee_unpaid";
			}
			const result = await actOnLead(db, member.lenderId, id, data);
			const note = actionNotes[data.action];
			if (!note) return result;
			const [type, text] = note;
			return andTell(result, () => notifyLead(db, id, "customer", type, text));
		},
		replyLead(c),
	);
}

export async function markBooked(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(
		c,
		"leadId",
		bookingSchema,
		await readJson(c),
		async (id, data) =>
			andTell(await bookLead(db, member.lenderId, id, data), () =>
				notifyLead(db, id, "customer", "booked", "Your booking is confirmed"),
			),
		replyLead(c),
	);
}

export async function replyDateChange(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(
		c,
		"leadId",
		dateChangeReplySchema,
		await readJson(c),
		async (id, { accept }) =>
			andTell(await answerDateChange(db, member.lenderId, id, accept), () =>
				notifyLead(
					db,
					id,
					"customer",
					accept ? "date_change_accepted" : "date_change_declined",
					accept ? "Your new date was accepted" : "Your new date was declined",
				),
			),
		replyLead(c),
	);
}

export async function requestCancel(c: Context<AppEnv>) {
	const form = await readCancel(c);
	if (!form) return c.json(apiError("proof_invalid"), 400);
	const { db, member, user } = c.var;
	const side = { lenderId: member.lenderId };
	return change(
		c,
		"leadId",
		cancelSchema,
		form.fields,
		async (id, data) =>
			andTell(
				await askCancel(db, user.id, id, side, data, form.saveProof),
				() =>
					notifyLead(
						db,
						id,
						"customer",
						"cancel_confirm",
						"The business asked to cancel, please confirm",
					),
			),
		replyLead(c),
	);
}

export async function cleaningDay(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(
		c,
		"leadId",
		cleaningSchema,
		await readJson(c),
		(id, { mark }) => markCleaning(db, member.lenderId, id, mark),
		replyLead(c),
	);
}

export async function updateJobs(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(
		c,
		"leadId",
		jobsSchema,
		await readJson(c),
		(id, { jobs }) => editJobs(db, member.lenderId, id, jobs),
		replyLead(c),
	);
}
