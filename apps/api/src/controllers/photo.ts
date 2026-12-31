import { accountLimits, photoKeySchema, photoLimitBytes } from "@sohala/shared";
import type { Context } from "hono";
import { photoType } from "../services/photo";
import type { AppEnv } from "../types";

export async function uploadPhoto(c: Context<AppEnv>) {
	const { photo } = await c.req.parseBody().catch(() => ({ photo: undefined }));
	if (!(photo instanceof File)) {
		return c.json({ message: "Send a photo file" }, 400);
	}
	if (photo.size > photoLimitBytes) {
		return c.json({ message: "Photo is too large" }, 413);
	}
	const bytes = await photo.arrayBuffer();
	const contentType = photoType(new Uint8Array(bytes));
	if (!contentType) {
		return c.json({ message: "Send a webp, jpeg or png photo" }, 400);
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
			return c.json({ message: "Add more photos after approval" }, 409);
		}
	}
	const key = `${lenderId}/${crypto.randomUUID()}`;
	await c.env.PHOTOS.put(key, bytes, { httpMetadata: { contentType } });
	return c.json({ key }, 201);
}

export async function getPhoto(c: Context<AppEnv>) {
	const key = photoKeySchema.safeParse(
		`${c.req.param("lenderId")}/${c.req.param("name")}`,
	);
	const photo = key.success ? await c.env.PHOTOS.get(key.data) : null;
	if (!photo) return c.json({ message: "Photo not found" }, 404);
	return c.body(photo.body, 200, {
		"Content-Type": photo.httpMetadata?.contentType ?? "image/webp",
		"Cache-Control": "public, max-age=31536000, immutable",
		"X-Content-Type-Options": "nosniff",
	});
}
