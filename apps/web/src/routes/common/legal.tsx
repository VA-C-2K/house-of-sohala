import { PageTitle } from "~/components/common/page-title";
import { getLang, plainPath, t } from "~/lib/i18n";
import { pageMeta } from "~/lib/seo";
import { contactEmail } from "~/lib/site";
import type { Route } from "./+types/legal";

export function loader({ params, request }: Route.LoaderArgs) {
	const { origin, pathname } = new URL(request.url);
	const path = plainPath(pathname.replace(/\.data$/, ""));
	return {
		lang: getLang(params.lang) ?? "en",
		origin,
		path,
		kind: path === "/terms" ? ("terms" as const) : ("privacy" as const),
	};
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin, path, kind } = loaderData;
	const { legal } = t(lang);
	const title = kind === "terms" ? legal.termsTitle : legal.privacyTitle;
	return pageMeta({
		origin,
		lang,
		path,
		title: `${title} | House of Sohala`,
		description: legal[kind][0].text[0],
	});
}

export default function Legal({ loaderData }: Route.ComponentProps) {
	const { lang, kind } = loaderData;
	const { legal } = t(lang);
	return (
		<div className="mx-auto max-w-2xl px-4 pb-8">
			<PageTitle
				lang={lang}
				title={kind === "terms" ? legal.termsTitle : legal.privacyTitle}
				backTo="/account"
			/>
			<p className="mt-2 text-muted text-sm">{legal.updated}</p>
			{legal[kind].map(({ heading, text }) => (
				<section key={heading} className="mt-6 flex flex-col gap-2">
					<h2 className="text-lg">{heading}</h2>
					{text.map((line) => (
						<p key={line}>{line}</p>
					))}
				</section>
			))}
			{contactEmail && (
				<p className="mt-6">
					{legal.contact}{" "}
					<a href={`mailto:${contactEmail}`} className="underline">
						{contactEmail}
					</a>
				</p>
			)}
		</div>
	);
}
