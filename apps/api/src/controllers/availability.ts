import {
	type ArtistAvailability,
	artistAvailabilitySchema,
	availabilitySchema,
	idSchema,
	type ListingAvailability,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { indiaDay, isArtistBusy, piecesLeft } from "../services/availability";
import { findShownLender, findShownListings } from "../services/catalog";
import type { AppEnv } from "../types";

export async function getAvailability(c: Context<AppEnv>) {
	const query = availabilitySchema.safeParse(c.req.query());
	if (!query.success) {
		return c.json({ message: z.prettifyError(query.error) }, 400);
	}
	const { listingIds, date, days } = query.data;
	if (date < indiaDay()) {
		return c.json({ message: "Pick a date from today" }, 400);
	}
	const listings = await findShownListings(c.var.db, { id: listingIds });
	const ids = listings
		.filter(
			({ category }) => category === "clothes" || category === "jewellery",
		)
		.map(({ id }) => id);
	return c.json<ListingAvailability[]>(
		await piecesLeft(c.var.db, ids, date, days),
	);
}

export async function getArtistAvailability(c: Context<AppEnv>) {
	const query = artistAvailabilitySchema.safeParse(c.req.query());
	if (!query.success) {
		return c.json({ message: z.prettifyError(query.error) }, 400);
	}
	const { date, time } = query.data;
	if (date < indiaDay()) {
		return c.json({ message: "Pick a date from today" }, 400);
	}
	const id = idSchema.safeParse(c.req.param("lenderId"));
	const lender = id.success ? await findShownLender(c.var.db, id.data) : null;
	if (!lender || lender.kind === "shop") {
		return c.json({ message: "Artist not found" }, 404);
	}
	const busy = await isArtistBusy(c.var.db, lender, date, time);
	return c.json<ArtistAvailability>({ busy });
}
