import { type AskResult, apiError, askSchema } from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { findShownListings, toPublicListings } from "../services/catalog";
import { readFilters } from "../services/reet";
import type { AppEnv } from "../types";
import { readJson } from "./change";

const answerSize = 12;

export async function askReet(c: Context<AppEnv>) {
	const body = askSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const filters = await readFilters(c.env, body.data.question);
	if (!filters || Object.values(filters).every((value) => value === null)) {
		return c.json<AskResult>({ filters, listings: [] });
	}

	const { category, person, occasion, type, colour, maxPrice } = filters;
	const has = (value: string | null, part: string | null) =>
		!part || !!value?.toLowerCase().includes(part.toLowerCase());
	const found = (await findShownListings(c.var.db))
		.filter(
			(item) =>
				(!category || item.category === category) &&
				(!person || item.person === person || item.person === "both") &&
				(!occasion || item.occasions.includes(occasion)) &&
				has(item.type, type) &&
				has(item.colour, colour) &&
				(!maxPrice || (item.price !== null && item.price <= maxPrice)),
		)
		.slice(0, answerSize);
	const listings = await toPublicListings(c.var.db, found);
	return c.json<AskResult>({ filters, listings });
}
