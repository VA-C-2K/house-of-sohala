import { redirect } from "react-router";
import { safeNext } from "~/lib/auth.server";
import type { Route } from "./+types/auth-google";

export async function action({ request, context }: Route.ActionArgs) {
	if (!context.auth) throw new Response("Not found", { status: 404 });
	const { origin } = new URL(request.url);
	const form = await request.formData();
	const next = safeNext(String(form.get("next") ?? ""));
	const { data, error } = await context.auth.client.auth.signInWithOAuth({
		provider: "google",
		options: {
			redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
		},
	});
	if (error || !data.url) throw redirect("/sign-in?failed=1");
	return redirect(data.url);
}
