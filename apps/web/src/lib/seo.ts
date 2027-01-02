import type { Lang } from "@sohala/shared";
import { languages, localePath } from "./i18n";
import { hideFromSearch } from "./site";

type Page = {
	origin: string;
	lang: Lang;
	path: string;
	title: string;
	description: string;
	hidden?: boolean;
	site?: boolean;
};

function siteFacts(origin: string) {
	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebSite",
				name: "House of Sohala",
				alternateName: "Sohala",
				url: origin,
				potentialAction: {
					"@type": "SearchAction",
					target: `${origin}/search?q={query}`,
					"query-input": "required name=query",
				},
			},
			{
				"@type": "Organization",
				name: "House of Sohala",
				url: origin,
				logo: `${origin}/icon-512.png`,
			},
		],
	};
}

export function pageMeta(page: Page) {
	const link = (lang: Lang) => page.origin + localePath(lang, page.path);
	return [
		{ title: page.title },
		{ name: "description", content: page.description },
		{ property: "og:type", content: "website" },
		{ property: "og:site_name", content: "House of Sohala" },
		{ property: "og:title", content: page.title },
		{ property: "og:description", content: page.description },
		{ property: "og:url", content: link(page.lang) },
		{ property: "og:image", content: `${page.origin}/share.jpg` },
		{ property: "og:image:width", content: "1200" },
		{ property: "og:image:height", content: "630" },
		{ name: "twitter:card", content: "summary_large_image" },
		{ tagName: "link", rel: "canonical", href: link(page.lang) },
		{
			tagName: "link",
			rel: "alternate",
			hrefLang: "x-default",
			href: link("en"),
		},
		...languages.map((lang) => ({
			tagName: "link",
			rel: "alternate",
			hrefLang: lang,
			href: link(lang),
		})),
		...(page.hidden || hideFromSearch
			? [{ name: "robots", content: "noindex" }]
			: []),
		...(page.site ? [{ "script:ld+json": siteFacts(page.origin) }] : []),
	];
}
