import {
	apiError,
	jsonLimitBytes,
	maxFeedbackPhotos,
	photoLimitBytes,
} from "@sohala/shared";
import type { Context } from "hono";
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

const visitorIp = (c: Context<AppEnv>) =>
	c.req.header("cf-connecting-ip") ?? c.req.header("x-visitor-ip");

export const limitIp = createMiddleware<AppEnv>(async (c, next) => {
	const ip = visitorIp(c);
	if (ip) {
		const binding = c.req.method === "GET" ? "IP_READ_LIMIT" : "IP_WRITE_LIMIT";
		const { success } = await c.env[binding].limit({ key: ip });
		if (!success) return c.json(apiError("too_many_requests"), 429);
	}
	await next();
});

export const limitUser = createMiddleware<AppEnv>(async (c, next) => {
	const { sub } = c.var.jwtPayload as { sub: string };
	const binding = c.req.method === "GET" ? "READ_LIMIT" : "WRITE_LIMIT";
	const { success } = await c.env[binding].limit({ key: sub });
	if (!success) return c.json(apiError("too_many_requests"), 429);
	await next();
});

export const limitVisitor = (binding: "ASK_LIMIT" | "WRITE_LIMIT") =>
	createMiddleware<AppEnv>(async (c, next) => {
		const key = `ip:${visitorIp(c) ?? ""}`;
		const { success } = await c.env[binding].limit({ key });
		if (!success) {
			const code = binding === "ASK_LIMIT" ? "ask_limit" : "too_many_requests";
			return c.json(apiError(code), 429);
		}
		await next();
	});
