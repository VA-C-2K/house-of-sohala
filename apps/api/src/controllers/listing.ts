import {
	ForeignKeyConstraintError,
	type Listing,
	UniqueConstraintError,
} from "@sohala/db";
import {
	type BusinessListing,
	basicLimits,
	idSchema,
	listingSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import {
	findListing,
	listListings,
	saveListing,
	toBusinessListing,
} from "../services/listing";
import type { AppEnv } from "../types";

const newListing = {
	person: null,
	type: null,
	colour: null,
	code: null,
	isPrivate: true,
	status: "live",
	price: null,
	worth: null,
	deposit: null,
	note: null,
	venue: null,
	included: [],
	occasions: [],
	photos: [],
	sizes: [{ size: "", pieces: 1, isAvailable: true }],
};

function findRequested(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("listingId"));
	return id.success
		? findListing(c.var.db, c.var.member.lenderId, id.data)
		: null;
}

async function save(c: Context<AppEnv>, old: Listing | null) {
	const body = await c.req.json().catch(() => null);
	const draft = { ...(old?.get({ plain: true }) ?? newListing), ...body };
	if (draft.category === "feta" || draft.category === "makeup") {
		draft.person ??= "both";
	}
	const item = listingSchema.safeParse(draft);
	if (!body || !item.success) {
		const message = item.success
			? "Send the item"
			: z.prettifyError(item.error);
		return c.json({ message }, 400);
	}

	const { db, member } = c.var;
	const lender = await db.Lender.findByPk(member.lenderId, {
		rejectOnEmpty: true,
	});
	const { category, photos } = item.data;
	const kind =
		category === "clothes" || category === "jewellery" ? "shop" : category;
	if (kind !== lender.kind) {
		return c.json({ message: "This business cannot list that" }, 400);
	}
	if (photos.some((key) => !key.startsWith(`${lender.id}/`))) {
		return c.json({ message: "Photo not found" }, 400);
	}
	if (
		!old &&
		lender.plan === "basic" &&
		(await db.Listing.count({ where: { lenderId: lender.id } })) >=
			basicLimits.items
	) {
		const message = `The Basic plan allows ${basicLimits.items} items`;
		return c.json({ message }, 403);
	}

	try {
		const id = await saveListing(db, old, lender.id, item.data);
		if (id === null) {
			const message = "That many pieces are already booked or held";
			return c.json({ message }, 409);
		}
		const saved = await findListing(db, lender.id, id);
		return c.json<BusinessListing>(
			toBusinessListing(saved as Listing),
			old ? 200 : 201,
		);
	} catch (error) {
		if (error instanceof UniqueConstraintError) {
			return c.json({ message: "Another item has this code" }, 409);
		}
		if (error instanceof ForeignKeyConstraintError) {
			return c.json({ message: "This size has bookings or enquiries" }, 409);
		}
		throw error;
	}
}

export async function getListings(c: Context<AppEnv>) {
	const listings = await listListings(c.var.db, c.var.member.lenderId);
	return c.json<BusinessListing[]>(listings.map(toBusinessListing));
}

export function createListing(c: Context<AppEnv>) {
	return save(c, null);
}

export async function updateListing(c: Context<AppEnv>) {
	const listing = await findRequested(c);
	if (!listing) return c.json({ message: "Item not found" }, 404);
	return save(c, listing);
}

export async function removeListing(c: Context<AppEnv>) {
	const listing = await findRequested(c);
	if (!listing) return c.json({ message: "Item not found" }, 404);
	try {
		await listing.destroy();
	} catch (error) {
		if (error instanceof ForeignKeyConstraintError) {
			const message =
				"This item has bookings or enquiries, so it can only be hidden";
			return c.json({ message }, 409);
		}
		throw error;
	}
	return c.body(null, 204);
}
