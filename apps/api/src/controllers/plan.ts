import {
	apiError,
	feePaidSchema,
	idSchema,
	type PlanInfo,
	planSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { changePlan, findPlan } from "../services/plan";
import type { AppEnv } from "../types";
import { readJson } from "./change";

export async function getPlan(c: Context<AppEnv>) {
	return c.json<PlanInfo>(await findPlan(c.var.db, c.var.member.lenderId));
}

export async function updatePlan(c: Context<AppEnv>) {
	const body = planSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, member } = c.var;
	if (!(await changePlan(db, member.lenderId, body.data.plan))) {
		return c.json(apiError("plan_change_wait"), 409);
	}
	return c.json<PlanInfo>(await findPlan(db, member.lenderId));
}

export async function getFees(c: Context<AppEnv>) {
	const { Fee, Lender } = c.var.db;
	const fees = await Fee.findAll({
		where: { paidAt: null },
		include: {
			model: Lender,
			as: "lender",
			attributes: ["id", "name", "phone"],
		},
		order: [["dueOn", "ASC"]],
		limit: 500,
	});
	return c.json(
		fees.map(({ id, month, amount, dueOn, lender }) => ({
			id,
			month,
			amount,
			dueOn,
			lender: lender && {
				id: lender.id,
				name: lender.name,
				phone: lender.phone,
			},
		})),
	);
}

export async function markFee(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("feeId"));
	const body = feePaidSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const fee = id.success ? await c.var.db.Fee.findByPk(id.data) : null;
	if (!fee) return c.json(apiError("not_found"), 404);
	const { paid } = body.data;
	await fee.update({
		paidAt: paid ? new Date() : null,
		markedBy: c.var.user.id,
	});
	return c.body(null, 204);
}
