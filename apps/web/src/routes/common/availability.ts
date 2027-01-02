import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/availability";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const { search } = new URL(request.url);
	const lender = params.lenderId ? `/${Number(params.lenderId)}` : "";
	const response = await callApi(context, `/availability${lender}${search}`);
	return new Response(response.body, {
		status: response.status,
		headers: {
			"Content-Type": "application/json",
			"Cache-Control": "no-store",
		},
	});
}
