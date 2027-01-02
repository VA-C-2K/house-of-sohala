import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/proof";

export async function loader({ params, context }: Route.LoaderArgs) {
	const id = Number(params.requestId);
	if (!Number.isInteger(id) || id < 1) {
		throw new Response("Not found", { status: 404 });
	}
	const response = await callApi(context, `/admin/cancellations/${id}/proof`);
	return new Response(response.body, {
		status: response.status,
		headers: {
			"Content-Type": response.headers.get("Content-Type") ?? "image/webp",
			"Cache-Control": "private, no-store",
			"X-Content-Type-Options": "nosniff",
		},
	});
}
