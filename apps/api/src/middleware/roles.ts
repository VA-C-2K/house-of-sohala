import { apiError, idSchema, type MemberRole } from "@sohala/shared";
import { createMiddleware } from "hono/factory";
import { planOn } from "../services/plan";
import { findMembership } from "../services/user";
import type { AppEnv } from "../types";

export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
	if (!c.var.user.isAdmin) return c.json(apiError("not_allowed"), 403);
	await next();
});

export function requireMember(...roles: MemberRole[]) {
	return createMiddleware<AppEnv>(async (c, next) => {
		const lenderId = idSchema.safeParse(c.req.param("lenderId"));
		const member = lenderId.success
			? await findMembership(c.var.db, c.var.user, lenderId.data)
			: null;
		if (!member || !roles.includes(member.role)) {
			return c.json(apiError("not_allowed"), 403);
		}
		if (member.role === "staff") {
			const lender = await c.var.db.Lender.findByPk(member.lenderId, {
				rejectOnEmpty: true,
			});
			if (planOn(lender) === "basic") {
				return c.json(apiError("plan_no_staff"), 403);
			}
		}
		c.set("member", member);
		await next();
	});
}
