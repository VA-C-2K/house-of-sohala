import { redirect } from "react-router";
import { safeNext } from "~/lib/auth.server";
import type { Route } from "./+types/auth-callback";

export async function loader({ request, context }: Route.LoaderArgs) {
	if (!context.auth) throw new Response("Not found", { status: 404 });
	const { searchParams } = new URL(request.url);
	const code = searchParams.get("code");
	const { error } = code
		? await context.auth.client.auth.exchangeCodeForSession(code)
		: { error: true };
	if (error) return redirect("/sign-in?failed=1");
	return redirect(safeNext(searchParams.get("next")));
}
