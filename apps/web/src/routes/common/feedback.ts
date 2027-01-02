import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/feedback";

const headers = { "Cache-Control": "no-store" };

export async function action({ request, context }: Route.ActionArgs) {
	const isReport = request.method === "PUT";
	const { id } = isReport ? await request.json<{ id: number }>() : { id: 0 };
	const response = await callApi(
		context,
		isReport ? `/feedback/${id}/report` : "/feedback",
		{ method: "POST", body: isReport ? null : await request.formData() },
	);
	return new Response(response.status === 204 ? null : response.body, {
		status: response.status,
		headers,
	});
}
