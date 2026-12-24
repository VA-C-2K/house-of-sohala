import { Link, Outlet } from "react-router";
import { getLang, languageNames, languages, localePath, t } from "~/i18n";
import type { Route } from "./+types/layout";

export function loader({ params }: Route.LoaderArgs) {
	const lang = getLang(params.lang);
	if (!lang) throw new Response("Not found", { status: 404 });
	return { lang };
}

export default function Layout({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	return (
		<>
			<header className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
				<Link
					to={localePath(lang, "/")}
					className="font-display text-xl text-maroon"
				>
					{t(lang).appName}
				</Link>
				<nav className="flex gap-3 text-sm">
					{languages.map((code) => (
						<Link
							key={code}
							to={localePath(code, "/")}
							aria-current={code === lang ? "page" : undefined}
							className={
								code === lang ? "font-semibold text-maroon" : "text-stone-600"
							}
						>
							{languageNames[code]}
						</Link>
					))}
				</nav>
			</header>
			<Outlet />
		</>
	);
}
