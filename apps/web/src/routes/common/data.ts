import { getAccount, runAction } from "~/lib/api.server";
import type { Route } from "./+types/data";

const headers = { "Cache-Control": "no-store" };

export async function loader({ request, context }: Route.LoaderArgs) {
	return Response.json(await getAccount(request, context), { headers });
}

export async function action({ request, context }: Route.ActionArgs) {
	const { result, cookie } = await runAction(request, context);
	return Response.json(result, {
		headers: cookie ? { ...headers, "Set-Cookie": cookie } : headers,
	});
}
