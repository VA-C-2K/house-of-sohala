import type { Likes } from "@sohala/shared";
import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/likes";

const headers = { "Cache-Control": "no-store" };

function idsOf({ listings, businesses }: Likes) {
	return {
		signedIn: true,
		listings: listings.map(({ id }) => id),
		businesses: businesses.map(({ id }) => id),
	};
}

export async function loader({ context }: Route.LoaderArgs) {
	const none = { signedIn: false, listings: [], businesses: [] };
	if (!context.auth) return Response.json(none, { headers });
	const response = await callApi(context, "/likes");
	if (response.status === 401 || response.status === 403) {
		return Response.json(none, { headers });
	}
	if (!response.ok) return Response.json(none, { status: 503, headers });
	return Response.json(idsOf(await response.json<Likes>()), { headers });
}

export async function action({ request, context }: Route.ActionArgs) {
	const isMerge = request.method === "PUT";
	const response = await callApi(context, isMerge ? "/likes/merge" : "/likes", {
		method: isMerge ? "POST" : request.method,
		headers: { "Content-Type": "application/json" },
		body: await request.text(),
	});
	if (isMerge && response.ok) {
		return Response.json(idsOf(await response.json<Likes>()), { headers });
	}
	return new Response(response.status === 204 ? null : response.body, {
		status: response.status,
		headers,
	});
}
