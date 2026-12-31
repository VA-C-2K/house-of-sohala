import { type CartItem, type Me, profileUpdateSchema } from "@sohala/shared";
import type { Context } from "hono";
import { listMyLenders } from "../services/user";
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
		return c.json({ message: "Check the phone number or cart" }, 400);
	}
	await c.var.user.update(body.data);
	return getMe(c);
}
