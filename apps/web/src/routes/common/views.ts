import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/views";

export async function action({ request, context }: Route.ActionArgs) {
	const response = await callApi(context, "/views", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: await request.text(),
	});
	return new Response(null, { status: response.status });
}
