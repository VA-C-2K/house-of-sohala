import type { PublicListing } from "@sohala/shared";
import { callApi, getLenders } from "~/lib/api.server";
import { listingsFrom } from "~/lib/catalog";
import { isService } from "~/store/rules";
import type { Route } from "./+types/ask";

type Filters = {
	category: string | null;
	person: string | null;
	occasion: string | null;
	type: string | null;
	colour: string | null;
	maxPrice: number | null;
} | null;

export async function action({ request, context }: Route.ActionArgs) {
	const response = await callApi(context, "/ask", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: await request.text(),
	});
	if (!response.ok) return new Response(null, { status: response.status });
	const { filters, listings } = await response.json<{
		filters: Filters;
		listings: PublicListing[];
	}>();
	const lenders = await getLenders(context);
	if (!lenders) return new Response(null, { status: 503 });
	const outfits = listingsFrom(listings, lenders).filter(
		({ category }) => !isService(category),
	);
	return Response.json(
		{ filters, outfits },
		{ headers: { "Cache-Control": "no-store" } },
	);
}
