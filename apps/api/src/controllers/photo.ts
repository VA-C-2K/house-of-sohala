import { photoKeySchema } from "@sohala/shared";
import type { Context } from "hono";
import type { AppEnv } from "../types";

const photoTypes = ["image/webp", "image/jpeg", "image/png"];

export async function uploadPhoto(c: Context<AppEnv>) {
	const contentType = c.req.header("content-type") ?? "";
	const bytes = await c.req.arrayBuffer();
	if (!photoTypes.includes(contentType) || bytes.byteLength === 0) {
		return c.json({ message: "Send a webp, jpeg or png photo" }, 400);
	}
	const key = `${c.var.member.lenderId}/${crypto.randomUUID()}`;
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
