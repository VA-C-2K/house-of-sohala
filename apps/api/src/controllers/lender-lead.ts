import {
	bookingSchema,
	cancelSchema,
	cleaningSchema,
	dateChangeReplySchema,
	type LeadResult,
	type LenderLead,
	leadActionSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { actOnLead, bookLead } from "../services/booking";
import { findLeads, toLenderLead } from "../services/lead";
import { answerDateChange, askCancel, markCleaning } from "../services/request";
import type { AppEnv } from "../types";
import { readCancel } from "./cancellation";
import { change, readJson } from "./change";

const replyLead =
	(c: Context<AppEnv>) =>
	async ({ warnings }: { warnings: string[] }, id: number) => {
		const where = { id, lenderId: c.var.member.lenderId };
		const [lead] = await findLeads(c.var.db, where);
		return c.json<LeadResult>({
			...toLenderLead(lead as NonNullable<typeof lead>),
			warnings,
		});
	};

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
		(id, data) => actOnLead(db, member.lenderId, id, data),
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
		(id, data) => bookLead(db, member.lenderId, id, data),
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
		(id, { accept }) => answerDateChange(db, member.lenderId, id, accept),
		replyLead(c),
	);
}

export async function requestCancel(c: Context<AppEnv>) {
	const form = await readCancel(c);
	if (!form) return c.json({ message: "Send a small photo as proof" }, 400);
	const { db, member, user } = c.var;
	const side = { lenderId: member.lenderId };
	return change(
		c,
		"leadId",
		cancelSchema,
		form.fields,
		(id, data) => askCancel(db, user.id, id, side, data, form.saveProof),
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
