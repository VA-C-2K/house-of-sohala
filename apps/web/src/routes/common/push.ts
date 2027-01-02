import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/push";

export async function loader({ context }: Route.LoaderArgs) {
	const response = await callApi(context, "/push/key");
	const { key } = response.ok
		? await response.json<{ key: string | null }>()
		: { key: null };
	return Response.json({ key }, { headers: { "Cache-Control": "no-store" } });
}

export async function action({ request, context }: Route.ActionArgs) {
	const response = await callApi(context, "/me/push", {
		method: request.method,
		headers: { "Content-Type": "application/json" },
		body: await request.text(),
	});
	return new Response(null, { status: response.status });
}
