import { getExport } from "~/lib/api.server";
import type { Route } from "./+types/export";

export async function loader({ request, context }: Route.LoaderArgs) {
	const before = Number(new URL(request.url).searchParams.get("before")) || 0;
	const page = await getExport(request, context, before).catch(() => null);
	return Response.json(page, {
		status: page ? 200 : 404,
		headers: { "Cache-Control": "no-store" },
	});
}
