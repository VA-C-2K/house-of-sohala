import { Op } from "@sohala/db";
import {
	accountLimits,
	apiError,
	type Business,
	photoKeySchema,
	photoLimitBytes,
	photoPathSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { countLastDay, photoType } from "../services/photo";
import type { AppEnv } from "../types";

export async function uploadPhoto(c: Context<AppEnv>) {
	const { photo } = await c.req.parseBody().catch(() => ({ photo: undefined }));
	if (!(photo instanceof File)) {
		return c.json(apiError("photo_missing"), 400);
	}
	if (photo.size > photoLimitBytes) {
		return c.json(apiError("photo_too_large"), 413);
	}
	const bytes = await photo.arrayBuffer();
	const contentType = photoType(new Uint8Array(bytes));
	if (!contentType) {
		return c.json(apiError("photo_type"), 400);
	}
	const { lenderId } = c.var.member;
	const lender = await c.var.db.Lender.findByPk(lenderId, {
		rejectOnEmpty: true,
	});
	if (!lender.approvedAt || lender.status === "rejected") {
		const { objects } = await c.env.PHOTOS.list({
			prefix: `${lenderId}/`,
			limit: accountLimits.pendingPhotos,
		});
		if (objects.length >= accountLimits.pendingPhotos) {
			return c.json(apiError("photo_pending_limit"), 409);
		}
	} else if (
		(await countLastDay(c.env.PHOTOS, `${lenderId}/`)) >=
		accountLimits.dailyPhotos
	) {
		return c.json(apiError("photo_daily_limit"), 409);
	}
	const key = `${lenderId}/${crypto.randomUUID()}`;
	await c.env.PHOTOS.put(key, bytes, { httpMetadata: { contentType } });
	return c.json({ key }, 201);
}

export async function removePhoto(c: Context<AppEnv>) {
	const { lenderId } = c.var.member;
	const key = photoKeySchema.safeParse(`${lenderId}/${c.req.param("name")}`);
	if (!key.success) return c.json(apiError("photo_not_found"), 404);
	const { Lender, Listing } = c.var.db;
	const lender = await Lender.findByPk(lenderId, { rejectOnEmpty: true });
	const isUsed =
		lender.coverPhotoKey === key.data ||
		(lender.profile as Business["profile"]).photos?.includes(key.data) ||
		(await Listing.count({
			where: { lenderId, photos: { [Op.contains]: [key.data] } },
		})) > 0;
	if (isUsed) {
		return c.json(apiError("photo_in_use"), 409);
	}
	await c.env.PHOTOS.delete(key.data);
	return c.body(null, 204);
}

export async function getPhoto(c: Context<AppEnv>) {
	const key = photoPathSchema.safeParse(
		`${c.req.param("lenderId")}/${c.req.param("name")}`,
	);
	const photo = key.success ? await c.env.PHOTOS.get(key.data) : null;
	if (!photo) return c.json(apiError("photo_not_found"), 404);
	return c.body(photo.body, 200, {
		"Content-Type": photo.httpMetadata?.contentType ?? "image/webp",
		"Cache-Control": "public, max-age=31536000, immutable",
		"X-Content-Type-Options": "nosniff",
	});
}
