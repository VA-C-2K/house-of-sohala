import { getLang, type Lang } from "./i18n";

export function notReady(): { lang: Lang } {
	throw new Response("Not found", { status: 404 });
}

export function hiddenMeta(title: string) {
	return [
		{ title: `${title} | House of Sohala` },
		{ name: "robots", content: "noindex" },
	];
}

export function workPage(param: string | undefined) {
	const lang = getLang(param);
	if (!lang) throw new Response("Not found", { status: 404 });
	return { lang };
}
