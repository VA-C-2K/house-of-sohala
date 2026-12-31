import {
	accountLimits,
	type Business,
	lenderCreateSchema,
	lenderUpdateSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { createLender, toBusiness } from "../services/lender";
import type { AppEnv } from "../types";

export async function registerBusiness(c: Context<AppEnv>) {
	const body = lenderCreateSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json({ message: z.prettifyError(body.error) }, 400);
	}
	const owned = await c.var.db.LenderMember.count({
		where: { userId: c.var.user.id, role: "owner" },
	});
	if (owned >= accountLimits.businesses) {
		return c.json({ message: "Business limit reached" }, 409);
	}
	const { kind, teams, whatsapp, address, ...values } = body.data;
	const lender = await createLender(c.var.db, c.var.user, {
		...values,
		kind,
		address: address ?? "",
		whatsapp: whatsapp ?? values.phone,
		teams:
			kind === "shop"
				? []
				: teams?.some(({ active }) => active)
					? teams
					: [{ id: 1, name: "", active: true }],
	});
	return c.json<Business>(toBusiness(lender), 201);
}

export async function getBusiness(c: Context<AppEnv>) {
	const lender = await c.var.db.Lender.findByPk(c.var.member.lenderId, {
		rejectOnEmpty: true,
	});
	return c.json<Business>(toBusiness(lender));
}

export async function updateBusiness(c: Context<AppEnv>) {
	const body = lenderUpdateSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json({ message: z.prettifyError(body.error) }, 400);
	}
	const lender = await c.var.db.Lender.findByPk(c.var.member.lenderId, {
		rejectOnEmpty: true,
	});
	const { teams, profile, ...values } = body.data;

	const keys = [values.coverPhotoKey, ...(profile?.photos ?? [])];
	if (keys.some((key) => key && !key.startsWith(`${lender.id}/`))) {
		return c.json({ message: "Photo not found" }, 400);
	}
	const isArtist = lender.kind !== "shop";
	if (teams && isArtist) {
		const ids = new Set(teams.map(({ id }) => id));
		const keepsOld = lender.teams.every(({ id }) => ids.has(id));
		if (!keepsOld || !teams.some(({ active }) => active)) {
			return c.json({ message: "Switch a team off, do not remove it" }, 400);
		}
	}
	const moved =
		values.address !== undefined && values.address !== lender.address;

	await lender.update({
		...values,
		...(teams && isArtist && { teams }),
		...(profile && { profile: { ...lender.profile, ...profile } }),
		...((moved || lender.status === "rejected") && { status: "pending" }),
	});
	return c.json<Business>(toBusiness(lender));
}
