import {
	apiError,
	type CartItem,
	type Me,
	profileUpdateSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { removePhotos } from "../services/feedback";
import { deleteAccount, listMyLenders } from "../services/user";
import type { AppEnv } from "../types";

export async function getMe(c: Context<AppEnv>) {
	const { id, email, name, phone, isAdmin } = c.var.user;
	const lenders = await listMyLenders(c.var.db, c.var.user);
	return c.json<Me>({
		id,
		email,
		name,
		phone: phone ?? null,
		isAdmin,
		lenders,
		cart: (c.var.user.cart ?? []) as CartItem[],
	});
}

export async function updateMe(c: Context<AppEnv>) {
	const body = profileUpdateSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json(apiError("profile_invalid"), 400);
	}
	await c.var.user.update(body.data);
	return getMe(c);
}

export async function deleteMe(c: Context<AppEnv>) {
	const key = c.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!key) return c.json(apiError("server_error"), 500);
	const result = await deleteAccount(c.var.db, c.var.user, {
		url: c.env.SUPABASE_URL,
		key,
	});
	if (typeof result === "string") return c.json(apiError(result), 409);
	c.executionCtx.waitUntil(removePhotos(c.env.PHOTOS, result));
	return c.body(null, 204);
}
