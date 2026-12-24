import { getLang, t } from "~/i18n";
import type { Route } from "./+types/home";

export function loader({ params }: Route.LoaderArgs) {
	return { lang: getLang(params.lang) ?? "en" };
}

export function meta({ loaderData }: Route.MetaArgs) {
	const text = t(loaderData?.lang ?? "en");
	return [
		{ title: `${text.appName}: ${text.tagline}` },
		{ name: "description", content: text.intro },
	];
}

export default function Home({ loaderData }: Route.ComponentProps) {
	const text = t(loaderData.lang);
	return (
		<main className="mx-auto max-w-2xl px-4 py-16">
			<h1 className="font-display text-3xl text-maroon">{text.tagline}</h1>
			<p className="mt-4 text-stone-700">{text.intro}</p>
			<div className="mt-8 flex justify-end">
				<button
					type="button"
					className="rounded-lg bg-maroon px-5 py-3 text-white"
				>
					{text.browse}
				</button>
			</div>
		</main>
	);
}
