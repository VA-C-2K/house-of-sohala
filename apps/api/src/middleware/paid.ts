import { apiError } from "@sohala/shared";
import { createMiddleware } from "hono/factory";
import { isLocked } from "../services/plan";
import type { AppEnv } from "../types";

export const requirePaid = createMiddleware<AppEnv>(async (c, next) => {
	if (await isLocked(c.var.db, c.var.member.lenderId)) {
		return c.json(apiError("fee_unpaid"), 403);
	}
	await next();
});
