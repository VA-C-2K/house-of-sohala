import { jsonLimitBytes, photoLimitBytes } from "@sohala/shared";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types";

const jsonLimit = bodyLimit({
	maxSize: jsonLimitBytes,
	onError: (c) => c.json({ message: "Request is too large" }, 413),
});
const photoLimit = bodyLimit({
	maxSize: photoLimitBytes + 4 * 1024,
	onError: (c) => c.json({ message: "Photo is too large" }, 413),
});

const takesFile = (path: string) =>
	path.endsWith("/photos") || path.endsWith("/cancellation");

export const limitBody = createMiddleware<AppEnv>((c, next) =>
	(takesFile(c.req.path) ? photoLimit : jsonLimit)(c, next),
);

export const limitWrites = createMiddleware<AppEnv>(async (c, next) => {
	if (c.req.method !== "GET") {
		const { sub } = c.var.jwtPayload as { sub: string };
		const { success } = await c.env.WRITE_LIMIT.limit({ key: sub });
		if (!success) {
			return c.json({ message: "Too many requests, wait a minute" }, 429);
		}
	}
	await next();
});
