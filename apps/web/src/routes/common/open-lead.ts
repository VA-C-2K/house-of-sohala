import { redirect } from "react-router";
import { getLeadTarget } from "~/lib/api.server";
import { getLang, localePath } from "~/lib/i18n";
import type { Route } from "./+types/open-lead";

export async function loader({ request, params, context }: Route.LoaderArgs) {
	const lang =
		getLang(new URL(request.url).searchParams.get("lang") ?? undefined) ?? "en";
	const { to, cookie } = await getLeadTarget(request, context, params.ref);
	return redirect(localePath(lang, to), {
		headers: cookie ? { "Set-Cookie": cookie } : {},
	});
}
