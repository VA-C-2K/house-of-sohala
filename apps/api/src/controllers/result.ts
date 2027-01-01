import { apiError, monthSchema, viewSchema } from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { indiaDay } from "../services/availability";
import { findShownLender, findShownListings } from "../services/catalog";
import { planOn } from "../services/plan";
import { addView, findResult } from "../services/result";
import type { AppEnv } from "../types";
import { readJson } from "./change";

export async function countView(c: Context<AppEnv>) {
	const body = viewSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db } = c.var;
	const { listingId, lenderId } = body.data;
	if (listingId) {
		const [listing] = await findShownListings(db, { id: listingId });
		if (listing) await addView(db, listing.lenderId, listing.id);
	} else if (lenderId && (await findShownLender(db, lenderId))) {
		await addView(db, lenderId, null);
	}
	return c.body(null, 204);
}

export async function getResult(c: Context<AppEnv>) {
	const query = monthSchema.safeParse(c.req.query());
	if (!query.success) {
		return c.json(apiError("invalid", z.prettifyError(query.error)), 400);
	}
	const { db, member } = c.var;
	const lender = await db.Lender.findByPk(member.lenderId, {
		rejectOnEmpty: true,
	});
	if (planOn(lender) !== "full") {
		return c.json(apiError("plan_no_results"), 403);
	}
	const month = query.data.month ?? indiaDay().slice(0, 7);
	return c.json(await findResult(db, lender.id, month));
}
