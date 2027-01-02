import {
	apiError,
	type Business,
	type BusinessDetails,
	lenderCreateSchema,
	lenderUpdateSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { createLender, toBusiness } from "../services/lender";
import { isLocked, planOn } from "../services/plan";
import type { AppEnv } from "../types";

export async function registerBusiness(c: Context<AppEnv>) {
	const body = lenderCreateSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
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
	if (!lender) return c.json(apiError("business_limit"), 409);
	return c.json<Business>(toBusiness(lender), 201);
}

export async function getBusiness(c: Context<AppEnv>) {
	const { db, member } = c.var;
	const lender = await db.Lender.findByPk(member.lenderId, {
		rejectOnEmpty: true,
	});
	return c.json<BusinessDetails>({
		...toBusiness(lender),
		plan: planOn(lender),
		locked: await isLocked(db, lender.id),
	});
}

export async function updateBusiness(c: Context<AppEnv>) {
	const body = lenderUpdateSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const lender = await c.var.db.Lender.findByPk(c.var.member.lenderId, {
		rejectOnEmpty: true,
	});
	const { teams, profile, ...values } = body.data;

	const keys = [values.coverPhotoKey, ...(profile?.photos ?? [])];
	if (keys.some((key) => key && !key.startsWith(`${lender.id}/`))) {
		return c.json(apiError("photo_not_found"), 400);
	}
	const isArtist = lender.kind !== "shop";
	if (teams && isArtist) {
		const ids = new Set(teams.map(({ id }) => id));
		const keepsOld = lender.teams.every(({ id }) => ids.has(id));
		if (!keepsOld || !teams.some(({ active }) => active)) {
			return c.json(apiError("keep_teams"), 400);
		}
	}
	const isRechecked = (["name", "address", "phone", "whatsapp"] as const).some(
		(key) => values[key] !== undefined && values[key] !== lender[key],
	);

	await lender.update({
		...values,
		...(teams && isArtist && { teams }),
		...(profile && { profile: { ...lender.profile, ...profile } }),
		...((isRechecked || lender.status === "rejected") && {
			status: "pending",
			rejectReason: null,
		}),
	});
	return c.json<Business>(toBusiness(lender));
}
