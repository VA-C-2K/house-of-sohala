import { type Business, idSchema, lenderReviewSchema } from "@sohala/shared";
import type { Context } from "hono";
import { toBusiness } from "../services/lender";
import type { AppEnv } from "../types";

export async function getApplicants(c: Context<AppEnv>) {
	const lenders = await c.var.db.Lender.findAll({
		where: { status: "pending" },
		order: [["createdAt", "ASC"]],
	});
	return c.json<Business[]>(lenders.map(toBusiness));
}

export async function reviewApplicant(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("lenderId"));
	const body = lenderReviewSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json({ message: "Approve or reject" }, 400);
	}
	const lender = id.success
		? await c.var.db.Lender.findOne({
				where: { id: id.data, status: ["pending", "approved"] },
			})
		: null;
	if (!lender) return c.json({ message: "Nothing to check" }, 404);

	const { status } = body.data;
	await lender.update(
		status === "approved"
			? {
					status,
					approvedAt: lender.approvedAt ?? new Date(),
					approvedBy: c.var.user.id,
				}
			: { status },
	);
	return c.json<Business>(toBusiness(lender));
}
