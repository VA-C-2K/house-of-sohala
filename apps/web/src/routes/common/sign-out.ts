import { redirect } from "react-router";
import { safeNext } from "~/lib/auth.server";
import type { Route } from "./+types/sign-out";

export async function action({ request, context }: Route.ActionArgs) {
	const form = await request.formData();
	await context.auth?.client.auth.signOut();
	return redirect(safeNext(String(form.get("next") ?? "")));
}
