import { createDb } from "@sohala/db";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types";

function withDb(binding: "HYPERDRIVE_CACHED" | "HYPERDRIVE_LIVE") {
	return createMiddleware<AppEnv>(async (c, next) => {
		const db = createDb(c.env[binding].connectionString);
		c.set("db", db);
		await next();
		c.executionCtx.waitUntil(
			Promise.all(db.pending).then(() => db.sequelize.close()),
		);
	});
}

export const withLiveDb = withDb("HYPERDRIVE_LIVE");
export const withCachedDb = withDb("HYPERDRIVE_CACHED");
