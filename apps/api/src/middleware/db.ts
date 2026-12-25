import { createDb } from "@sohala/db";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types";

export const withDb = createMiddleware<AppEnv>(async (c, next) => {
	const db = createDb(c.env.HYPERDRIVE_CACHED.connectionString);
	c.set("db", db);
	await next();
	c.executionCtx.waitUntil(db.sequelize.close());
});
