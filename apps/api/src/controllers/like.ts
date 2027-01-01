import {
	apiError,
	type Like,
	type Likes,
	likeSchema,
	maxLikes,
	mergeLikesSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { findLiked, saveLikes, without } from "../services/like";
import type { AppEnv } from "../types";
import { readJson } from "./change";

export async function getLikes(c: Context<AppEnv>) {
	return c.json<Likes>(await findLiked(c.var.db, c.var.user.likes));
}

export async function addLike(c: Context<AppEnv>) {
	const body = likeSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, user } = c.var;
	const like = body.data;
	const { listings, businesses } = await findLiked(db, [like]);
	if (!listings.length && !businesses.length) {
		const code = like.kind === "listing" ? "item_not_found" : "shop_not_found";
		return c.json(apiError(code), 404);
	}
	const saved = await saveLikes(db, user.id, (likes) => [
		like,
		...without(likes, like),
	]);
	if (!saved) return c.json(apiError("like_limit"), 409);
	return c.body(null, 204);
}

export async function removeLike(c: Context<AppEnv>) {
	const body = likeSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, user } = c.var;
	await saveLikes(db, user.id, (likes) => without(likes, body.data));
	return c.body(null, 204);
}

export async function mergeLikes(c: Context<AppEnv>) {
	const body = mergeLikesSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, user } = c.var;
	const { listings, businesses } = await findLiked(db, body.data.likes);
	const found: Like[] = [
		...listings.map(({ id }) => ({ kind: "listing" as const, id })),
		...businesses.map(({ id }) => ({ kind: "business" as const, id })),
	];
	const saved = await saveLikes(db, user.id, (likes) =>
		[...found.reduce(without, likes), ...found].slice(0, maxLikes),
	);
	return c.json<Likes>(await findLiked(db, saved ?? []));
}
