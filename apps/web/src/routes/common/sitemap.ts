import { occasions } from "@sohala/shared";
import { getCatalog } from "~/lib/api.server";
import { categoriesOf, categoryPaths } from "~/lib/categories";
import { languages, localePath } from "~/lib/i18n";
import { outfitPath, outfitPaths, shopPath } from "~/lib/paths";
import type { Route } from "./+types/sitemap";

export async function loader({ request, context }: Route.LoaderArgs) {
	const { origin } = new URL(request.url);
	const { outfits, lenders } = await getCatalog(context);
	const shops = lenders ?? [];
	const paths = [
		"/",
		...(shops.length > 0 ? ["/stores"] : []),
		...Object.entries(categoryPaths)
			.filter(([name]) =>
				shops.some((shop) => categoriesOf(shop).some((own) => own === name)),
			)
			.map(([, path]) => path),
		...occasions
			.filter(
				(name) =>
					outfits.filter((item) => item.occasions.includes(name)).length >= 6,
			)
			.map((name) => outfitPaths[name]),
		...shops.map(shopPath),
		...outfits.map(outfitPath),
	];
	const links = paths.flatMap((path) =>
		languages.map(
			(lang) =>
				`<url><loc>${origin}${encodeURI(localePath(lang, path))}</loc></url>`,
		),
	);
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${links.join("")}</urlset>`,
		{ headers: { "Content-Type": "application/xml" } },
	);
}
