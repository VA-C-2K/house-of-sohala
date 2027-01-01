import {
	apiError,
	jsonLimitBytes,
	maxFeedbackPhotos,
	photoLimitBytes,
} from "@sohala/shared";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types";

const jsonLimit = bodyLimit({
	maxSize: jsonLimitBytes,
	onError: (c) => c.json(apiError("request_too_large"), 413),
});
const photoLimit = bodyLimit({
	maxSize: photoLimitBytes + 4 * 1024,
	onError: (c) => c.json(apiError("photo_too_large"), 413),
});

const feedbackLimit = bodyLimit({
	maxSize: maxFeedbackPhotos * photoLimitBytes + 8 * 1024,
	onError: (c) => c.json(apiError("photo_too_large"), 413),
});

const takesFile = (path: string) =>
	path.endsWith("/photos") || path.endsWith("/cancellation");

export const limitBody = createMiddleware<AppEnv>((c, next) => {
	if (c.req.path === "/feedback") return feedbackLimit(c, next);
	return (takesFile(c.req.path) ? photoLimit : jsonLimit)(c, next);
});

export const limitWrites = createMiddleware<AppEnv>(async (c, next) => {
	if (c.req.method !== "GET") {
		const { sub } = c.var.jwtPayload as { sub: string };
		const { success } = await c.env.WRITE_LIMIT.limit({ key: sub });
		if (!success) {
			return c.json(apiError("too_many_requests"), 429);
		}
	}
	await next();
});

export const limitVisitor = (binding: "ASK_LIMIT" | "WRITE_LIMIT") =>
	createMiddleware<AppEnv>(async (c, next) => {
		const ip = c.req.header("cf-connecting-ip") ?? c.req.header("x-visitor-ip");
		const key = `ip:${ip ?? ""}`;
		const { success } = await c.env[binding].limit({ key });
		if (!success) return c.json(apiError("too_many_requests"), 429);
		await next();
	});
