import { hideFromSearch } from "~/lib/site";
import type { Route } from "./+types/robots";

export function loader({ request }: Route.LoaderArgs) {
	const { origin } = new URL(request.url);
	const rules = hideFromSearch
		? "User-agent: *\nDisallow: /"
		: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml`;
	return new Response(rules, { headers: { "Content-Type": "text/plain" } });
}
