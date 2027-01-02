const otherRoutes = new Set([
	"data",
	"likes",
	"feedback",
	"views",
	"ask",
	"push",
	"me",
	"export",
	"open",
	"auth",
	"availability",
	"photos",
	"proofs",
	"assets",
	"api",
]);

const bots =
	/bot|crawl|spider|slurp|bing|yandex|duckduck|baidu|facebookexternalhit|whatsapp|telegram|preview|lighthouse/i;

export const langCookie = "lang";

function cookieLang(header: string | null) {
	const found = header?.match(/(?:^|;\s*)lang=(en|mr|hi)(?:;|$)/)?.[1];
	return found as "en" | "mr" | "hi" | undefined;
}

function headerLang(header: string | null) {
	const best = (header ?? "")
		.split(",")
		.map((part) => {
			const [tag = "", quality] = part.trim().split(";q=");
			return { tag: tag.toLowerCase(), q: quality ? Number(quality) : 1 };
		})
		.filter(({ tag, q }) => tag && q > 0)
		.sort((a, b) => b.q - a.q)[0];
	const primary = best?.tag.split("-")[0];
	return primary === "mr" || primary === "hi" ? primary : "en";
}

export function firstVisitRedirect(request: Request) {
	if (request.method !== "GET" && request.method !== "HEAD") return null;
	const url = new URL(request.url);
	const [first = ""] = url.pathname.split("/").filter(Boolean);
	if (first === "mr" || first === "hi") return null;
	if (otherRoutes.has(first) || /\.[a-z0-9]+$/i.test(url.pathname)) return null;
	if (!request.headers.get("Accept")?.includes("text/html")) return null;
	if (bots.test(request.headers.get("User-Agent") ?? "")) return null;
	const lang =
		cookieLang(request.headers.get("Cookie")) ??
		headerLang(request.headers.get("Accept-Language"));
	if (lang === "en") return null;
	const path = url.pathname === "/" ? "" : url.pathname;
	return new Response(null, {
		status: 302,
		headers: {
			Location: `/${lang}${path}${url.search}`,
			Vary: "Accept-Language, Cookie",
			"Cache-Control": "private, no-store",
		},
	});
}
