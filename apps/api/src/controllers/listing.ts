import {
	ForeignKeyConstraintError,
	type Listing,
	UniqueConstraintError,
} from "@sohala/db";
import {
	apiError,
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
import { planOn } from "../services/plan";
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

export function toDraft(body: object, old?: Listing | null) {
	const draft: Record<string, unknown> = {
		...(old?.get({ plain: true }) ?? newListing),
		...body,
	};
	if (draft.category === "feta" || draft.category === "makeup") {
		draft.person ??= "both";
	}
	return draft;
}

function findRequested(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("listingId"));
	return id.success
		? findListing(c.var.db, c.var.member.lenderId, id.data)
		: null;
}

async function save(c: Context<AppEnv>, old: Listing | null) {
	const body = await c.req.json().catch(() => null);
	const item = listingSchema.safeParse(toDraft(body, old));
	if (!body || !item.success) {
		const error = item.success
			? apiError("send_item")
			: apiError("invalid", z.prettifyError(item.error));
		return c.json(error, 400);
	}

	const { db, member } = c.var;
	const lender = await db.Lender.findByPk(member.lenderId, {
		rejectOnEmpty: true,
	});
	const { category, photos } = item.data;
	const kind =
		category === "clothes" || category === "jewellery" ? "shop" : category;
	if (kind !== lender.kind) {
		return c.json(apiError("wrong_kind"), 400);
	}
	if (photos.some((key) => !key.startsWith(`${lender.id}/`))) {
		return c.json(apiError("photo_not_found"), 400);
	}
	if (
		!old &&
		planOn(lender) === "basic" &&
		(await db.Listing.count({ where: { lenderId: lender.id } })) >=
			basicLimits.items
	) {
		return c.json(apiError("plan_item_limit"), 403);
	}

	try {
		const id = await saveListing(db, old, lender.id, item.data);
		if (id === null) {
			return c.json(apiError("pieces_in_use"), 409);
		}
		const saved = await findListing(db, lender.id, id);
		return c.json<BusinessListing>(
			toBusinessListing(saved as Listing),
			old ? 200 : 201,
		);
	} catch (error) {
		if (error instanceof UniqueConstraintError) {
			return c.json(apiError("code_taken"), 409);
		}
		if (error instanceof ForeignKeyConstraintError) {
			return c.json(apiError("size_in_use"), 409);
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
	if (!listing) return c.json(apiError("item_not_found"), 404);
	return save(c, listing);
}

export async function removeListing(c: Context<AppEnv>) {
	const listing = await findRequested(c);
	if (!listing) return c.json(apiError("item_not_found"), 404);
	try {
		await listing.destroy();
	} catch (error) {
		if (error instanceof ForeignKeyConstraintError) {
			return c.json(apiError("item_in_use"), 409);
		}
		throw error;
	}
	return c.body(null, 204);
}
