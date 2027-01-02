import {
	apiError,
	idSchema,
	type PublicLender,
	type PublicLenderPage,
	type PublicListing,
	type PublicListingPage,
} from "@sohala/shared";
import type { Context } from "hono";
import {
	findOffers,
	findShownLender,
	findShownLenders,
	findShownListings,
	toPublicLender,
	toPublicListings,
} from "../services/catalog";
import { findFeedback, findRating } from "../services/feedback";
import { findReviews } from "../services/review";
import type { AppEnv } from "../types";

export async function getLenders(c: Context<AppEnv>) {
	const lenders = await findShownLenders(c.var.db);
	const offers = await findOffers(
		c.var.db,
		lenders.map(({ id }) => id),
	);
	return c.json<PublicLender[]>(
		lenders.map((lender) =>
			toPublicLender(
				lender,
				offers.filter(({ lenderId }) => lenderId === lender.id),
			),
		),
	);
}

export async function getLender(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("lenderId"));
	const lender = id.success ? await findShownLender(c.var.db, id.data) : null;
	if (!lender) return c.json(apiError("shop_not_found"), 404);
	const listings = await findShownListings(c.var.db, { lenderId: lender.id });
	return c.json<PublicLenderPage>({
		...toPublicLender(lender, listings),
		listings: await toPublicListings(c.var.db, listings),
		reviews: await findReviews(c.var.db, lender.id),
		feedback: await findFeedback(c.var.db, { lenderId: lender.id }),
		rating: await findRating(c.var.db, { lenderId: lender.id }),
	});
}

export async function getPublicListings(c: Context<AppEnv>) {
	const listings = await findShownListings(c.var.db);
	return c.json<PublicListing[]>(await toPublicListings(c.var.db, listings));
}

export async function getPublicListing(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("listingId"));
	const listings = id.success
		? await findShownListings(c.var.db, { id: id.data })
		: [];
	const [listing] = await toPublicListings(c.var.db, listings);
	if (!listing) return c.json(apiError("item_not_found"), 404);
	return c.json<PublicListingPage>({
		...listing,
		feedback: await findFeedback(c.var.db, { listingId: listing.id }),
		rating: await findRating(c.var.db, { listingId: listing.id }),
	});
}
