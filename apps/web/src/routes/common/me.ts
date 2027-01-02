import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/me";

const headers = { "Cache-Control": "no-store" };

const paths: Record<string, string> = {
	profile: "/me",
	contact: "/leads/contact",
	enquiry: "/leads/enquiry",
	alerts: "/me/alerts",
	notifications: "/me/notifications",
	read: "/me/notifications/read",
};

async function forward({ request, params, context }: Route.ActionArgs) {
	const path = paths[params.what];
	if (!path) return new Response(null, { status: 404, headers });
	if (!context.auth) return new Response(null, { status: 401, headers });
	const id = new URL(request.url).searchParams.get("id");
	const isBody = request.method !== "GET" && request.method !== "DELETE";
	const response = await callApi(
		context,
		id && /^\d+$/.test(id) ? `${path}/${id}` : path,
		{
			method: request.method,
			headers: { "Content-Type": "application/json" },
			body: isBody ? await request.text() : undefined,
		},
	);
	return new Response(response.status === 204 ? null : response.body, {
		status: response.status,
		headers: { ...headers, "Content-Type": "application/json" },
	});
}

export const loader = (args: Route.LoaderArgs) => forward(args);
export const action = (args: Route.ActionArgs) => forward(args);
