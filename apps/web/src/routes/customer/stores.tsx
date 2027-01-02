import type { VendorCategory } from "@sohala/shared";
import { useNavigate } from "react-router";
import { ChipLinks } from "~/components/customer/chip-links";
import { LoadFailed } from "~/components/customer/load-failed";
import { VendorList } from "~/components/customer/vendor-list";
import { Choice, personIcons } from "~/components/ui/choice";
import { useCatalog } from "~/hooks/use-catalog";
import { getLenders } from "~/lib/api.server";
import {
	categoriesFor,
	categoriesOf,
	serves,
	storePaths,
} from "~/lib/categories";
import { getLang, localePath, plainPath, t } from "~/lib/i18n";
import { type Person, people, usePreferences } from "~/lib/preferences";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/stores";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const { origin, pathname, searchParams } = new URL(request.url);
	const path = plainPath(pathname.replace(/\.data$/, ""));
	const type = searchParams.get("type");
	const categories = Object.keys(storePaths) as VendorCategory[];
	const category = categories.find(
		(name) => storePaths[name] === path || name === type,
	);
	const lenders = await getLenders(context);
	return {
		lang: getLang(params.lang) ?? "en",
		origin,
		path,
		category,
		lenders: lenders?.filter(
			(lender) => !category || categoriesOf(lender).includes(category),
		),
	};
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin, path, category, lenders } = loaderData;
	const page = t(lang).pages[category ?? "stores"];
	return pageMeta({
		origin,
		lang,
		path,
		title: `${page.title} | House of Sohala`,
		description: page.description,
		hidden: !lenders?.length,
	});
}

export default function Stores({ loaderData }: Route.ComponentProps) {
	const { lang, category } = loaderData;
	const catalog = useCatalog({
		outfits: [],
		lenders: loaderData.lenders ?? null,
	});
	const lenders = catalog.lenders?.filter(
		(lender) => !category || categoriesOf(lender).includes(category),
	);
	const preferences = usePreferences();
	const navigate = useNavigate();
	const text = t(lang);

	const fits = (person: Person) =>
		!category || categoriesFor(person).includes(category);
	const person =
		people.find((name) => name === preferences.person && fits(name)) ??
		people.find(fits) ??
		"her";
	const categories = categoriesFor(person);
	const shown = lenders?.filter((lender) => serves(lender, person));

	function choosePerson(value: Person) {
		preferences.change({ person: value });
		if (!fits(value)) navigate(localePath(lang, "/stores"));
	}

	const chips = [
		{ name: text.all, path: "/stores", active: !category },
		...categories.map((name) => ({
			name: text[name],
			path: storePaths[name],
			active: name === category,
		})),
	];

	return (
		<>
			<h1 className="sr-only">
				{category ? text.pages[category].title : text.storesAndArtists}
			</h1>
			<div
				data-no-swipe
				className="flex touch-pan-x touch-pan-y gap-2 overflow-x-auto px-4 pt-4 pb-2 [scrollbar-width:none] lg:px-6"
			>
				<Choice
					label={text.who}
					options={people}
					names={text}
					icons={personIcons}
					value={person}
					onChange={choosePerson}
				/>
				<ChipLinks chips={chips} lang={lang} />
			</div>
			<div className="px-4 lg:px-6">
				{shown && shown.length > 0 && (
					<VendorList lenders={shown} lang={lang} person={person} />
				)}
				{shown?.length === 0 && (
					<p className="py-6 text-muted">{text.noStores}</p>
				)}
				{!shown && <LoadFailed lang={lang} />}
			</div>
		</>
	);
}
