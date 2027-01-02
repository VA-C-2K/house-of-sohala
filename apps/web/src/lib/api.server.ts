import type {
	Me,
	PublicFeedback,
	PublicLender,
	PublicLenderPage,
	PublicListing,
	PublicListingPage,
	Rating,
} from "@sohala/shared";
import type { AppLoadContext } from "react-router";
import { isService } from "~/store/rules";
import type { StoreStart } from "~/store/store";
import type { AccountData, ActionResult } from "~/store/types";
import {
	type Lender,
	type LenderPage,
	type Listing,
	lenderFrom,
	listingsFrom,
} from "./catalog";

export async function callApi(
	context: AppLoadContext,
	path: string,
	init: RequestInit = {},
) {
	const token = await context.auth?.token();
	const headers = new Headers(init.headers);
	if (token) headers.set("Authorization", `Bearer ${token}`);
	if (context.visitor) headers.set("x-visitor-ip", context.visitor);
	return context.cloudflare.env.API.fetch(`https://api${path}`, {
		...init,
		headers,
	});
}

export async function getMe(context: AppLoadContext) {
	if (!context.auth) return null;
	const response = await callApi(context, "/me");
	if (response.status === 401 || response.status === 403) return null;
	if (!response.ok) throw new Response("Unavailable", { status: 503 });
	return response.json<Me>();
}

async function readApi<Data>(context: AppLoadContext, path: string) {
	const response = await callApi(context, path);
	if (response.status === 404) throw new Response("Not found", { status: 404 });
	if (!response.ok) {
		console.error(`API ${path}: ${response.status}`);
		throw new Response("Unavailable", { status: 503 });
	}
	return response.json<Data>();
}

type Catalog = { outfits: Listing[]; lenders: Lender[] | null };

export async function getCatalog(context: AppLoadContext): Promise<Catalog> {
	try {
		const [lenders, listings] = await Promise.all([
			readApi<PublicLender[]>(context, "/lenders"),
			readApi<PublicListing[]>(context, "/listings"),
		]);
		const shown = lenders.map(lenderFrom);
		return {
			lenders: shown,
			outfits: listingsFrom(listings, shown).filter(
				({ category }) => !isService(category),
			),
		};
	} catch (error) {
		console.error(error);
		return { outfits: [], lenders: null };
	}
}

export async function getLenders(context: AppLoadContext) {
	try {
		return (await readApi<PublicLender[]>(context, "/lenders")).map(lenderFrom);
	} catch (error) {
		console.error(error);
		return null;
	}
}

export async function getLenderPage(
	context: AppLoadContext,
	id: number,
): Promise<LenderPage> {
	const { listings, feedback, reviews, rating, ...found } =
		await readApi<PublicLenderPage>(context, `/lenders/${id}`);
	const lender = lenderFrom(found);
	return {
		lender,
		listings: listingsFrom(listings, [lender]),
		feedback,
		reviews,
		rating,
	};
}

export async function getOutfit(
	context: AppLoadContext,
	id: number,
): Promise<{
	outfit: Listing;
	feedback: PublicFeedback[];
	rating: Rating;
}> {
	const { feedback, rating, ...listing } = await readApi<PublicListingPage>(
		context,
		`/listings/${id}`,
	);
	const lender = await readApi<PublicLender>(
		context,
		`/lenders/${listing.lenderId}`,
	);
	const [outfit] = listingsFrom([listing], [lenderFrom(lender)]);
	if (!outfit || isService(outfit.category)) {
		throw new Response("Not found", { status: 404 });
	}
	return { outfit, feedback, rating };
}
export async function getStoreStart(
	request: Request,
	context: AppLoadContext,
	isWorkPage: boolean,
): Promise<StoreStart | null> {
	if (!isWorkPage) return null;
	return (await import("./live.server")).getLiveStart(request, context);
}

export async function getAccount(
	request: Request,
	context: AppLoadContext,
): Promise<AccountData> {
	return (await import("./live.server")).getLiveAccount(request, context);
}

export async function getLeadTarget(
	request: Request,
	context: AppLoadContext,
	ref: string,
) {
	return (await import("./live.server")).getLiveLeadTarget(
		request,
		context,
		ref,
	);
}

export async function getExport(
	request: Request,
	context: AppLoadContext,
	before: number,
) {
	return (await import("./live.server")).getLiveExport(
		request,
		context,
		before,
	);
}

export async function runAction(
	request: Request,
	context: AppLoadContext,
): Promise<{ result: ActionResult; cookie?: string }> {
	return (await import("./live.server")).runLiveAction(request, context);
}
