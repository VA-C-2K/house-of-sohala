import { occasions } from "@sohala/shared";
import { Link } from "react-router";
import { PhotoTile } from "~/components/customer/photo-tile";
import { Choice, personIcons } from "~/components/ui/choice";
import { Icon } from "~/components/ui/icon";
import {
	categoriesFor,
	categoryPaths,
	categoryPhotos,
	occasionPhotos,
} from "~/lib/categories";
import { getLang, localePath, say, t } from "~/lib/i18n";
import { outfitPaths } from "~/lib/paths";
import { people, usePreferences } from "~/lib/preferences";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/categories";

export function loader({ params, request }: Route.LoaderArgs) {
	return {
		lang: getLang(params.lang) ?? "en",
		origin: new URL(request.url).origin,
	};
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin } = loaderData;
	return pageMeta({
		origin,
		lang,
		path: "/categories",
		title: `${say(lang, "Categories")} | House of Sohala`,
		description: t(lang).intro,
		hidden: true,
	});
}

export default function Categories({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	const { person, change } = usePreferences();
	const text = t(lang);
	return (
		<div className="flex flex-col gap-6 px-4 py-4 lg:px-6">
			<h1 className="sr-only">{say(lang, "Categories")}</h1>
			<div className="flex flex-col items-start gap-4">
				<Choice
					label={text.who}
					options={people}
					names={text}
					icons={personIcons}
					value={person}
					onChange={(value) => change({ person: value })}
				/>
				<div className="grid w-full grid-cols-2 gap-2 lg:grid-cols-3">
					{categoriesFor(person).map((category) => (
						<PhotoTile
							key={category}
							lang={lang}
							to={categoryPaths[category]}
							photo={categoryPhotos[person][category]}
							name={text[category]}
							className="first:col-span-2 lg:first:col-span-1"
							photoClass="h-32 lg:h-44"
						/>
					))}
				</div>
			</div>
			<section>
				<h2 className="text-lg">{text.dressFor}</h2>
				<div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-2 lg:grid-cols-4">
					{occasions.map((occasion) => (
						<PhotoTile
							key={occasion}
							lang={lang}
							to={outfitPaths[occasion]}
							photo={occasionPhotos[occasion]}
							name={text.occasions[occasion].name}
						/>
					))}
				</div>
			</section>
			<Link
				to={localePath(lang, "/stores")}
				viewTransition
				className="press flex min-h-14 items-center gap-4 border-line border-y"
			>
				<Icon name="store" />
				<span className="grow">{text.storesAndArtists}</span>
				<Icon name="next" />
			</Link>
		</div>
	);
}
