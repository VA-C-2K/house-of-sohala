import {
	apiError,
	idSchema,
	type LenderLead,
	paymentSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { toLenderLead } from "../services/lead";
import { addPayment, findDues, removePayment } from "../services/money";
import type { AppEnv } from "../types";
import { change, readJson } from "./change";
import { replyLead } from "./lender-lead";

export async function createPayment(c: Context<AppEnv>) {
	const { db, member, user } = c.var;
	return change(
		c,
		"leadId",
		paymentSchema,
		await readJson(c),
		(id, data) => addPayment(db, member.lenderId, user.id, id, data),
		replyLead(c),
	);
}

export async function deletePayment(c: Context<AppEnv>) {
	const { db, member } = c.var;
	const paymentId = idSchema.safeParse(c.req.param("paymentId"));
	if (!paymentId.success) return c.json(apiError("not_found"), 404);
	return change(
		c,
		"leadId",
		z.object({}),
		{},
		(id) => removePayment(db, member.lenderId, id, paymentId.data),
		replyLead(c),
	);
}

export async function getDues(c: Context<AppEnv>) {
	const leads = await findDues(c.var.db, c.var.member.lenderId);
	return c.json<LenderLead[]>(leads.map(toLenderLead));
}
