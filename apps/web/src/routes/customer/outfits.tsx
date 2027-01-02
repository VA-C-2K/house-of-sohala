import { useState } from "react";
import { PageTitle } from "~/components/common/page-title";
import { ChipLinks } from "~/components/customer/chip-links";
import {
	FilterButton,
	fitsFilters,
	noFilters,
} from "~/components/customer/filter-button";
import { LoadFailed } from "~/components/customer/load-failed";
import { OutfitGrid } from "~/components/customer/outfit-card";
import { SearchBox } from "~/components/customer/search-box";
import { VendorList } from "~/components/customer/vendor-list";
import { Actions, Button } from "~/components/ui/button";
import { Choice, personIcons } from "~/components/ui/choice";
import { useCatalog } from "~/hooks/use-catalog";
import { getCatalog } from "~/lib/api.server";
import type { Lender, Listing } from "~/lib/catalog";
import { categoriesOf, isFor, serves } from "~/lib/categories";
import { getLang, type Lang, plainPath, say, t } from "~/lib/i18n";
import {
	type OutfitPage,
	occasionFor,
	outfitPageFor,
	outfitPaths,
} from "~/lib/paths";
import { people, usePreferences } from "~/lib/preferences";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/outfits";

function hasWords(words: string[], values: string[]) {
	const all = values.join(" ").toLowerCase();
	return words.every((word) => all.includes(word));
}

function searchOutfits(outfits: Listing[], words: string[], lang: Lang) {
	const text = t(lang);
	return outfits.filter((outfit) =>
		hasWords(words, [
			outfit.name,
			outfit.colour ?? "",
			outfit.type ?? "",
			outfit.category,
			text[outfit.category],
			outfit.lender.name,
			...outfit.occasions,
			...outfit.occasions.map((occasion) => text.occasions[occasion].name),
		]),
	);
}

function searchLenders(lenders: Lender[], words: string[], lang: Lang) {
	return lenders.filter((lender) =>
		hasWords(words, [
			lender.name,
			...categoriesOf(lender).flatMap((name) => [name, t(lang)[name]]),
			lender.area,
		]),
	);
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const { origin, pathname, searchParams } = new URL(request.url);
	const lang = getLang(params.lang) ?? "en";
	const page = outfitPageFor(plainPath(pathname.replace(/\.data$/, "")));
	const query = searchParams.get("q")?.trim() ?? "";
	const { outfits, lenders } = await getCatalog(context);
	return { lang, origin, page, query, outfits, lenders };
}

type Results = { outfits: Listing[]; shops: Lender[] | null };

function resultsFor(
	page: OutfitPage,
	query: string,
	lang: Lang,
	outfits: Listing[],
	lenders: Lender[] | null,
): Results {
	const occasion = occasionFor(page);
	const words = query.toLowerCase().split(/\s+/);
	if (occasion) {
		return {
			outfits: outfits.filter((item) => item.occasions.includes(occasion)),
			shops: [],
		};
	}
	if (page !== "search") {
		return {
			outfits: outfits.filter((item) => item.category === page),
			shops:
				lenders?.filter((item) =>
					categoriesOf(item).some((name) => name === page),
				) ?? null,
		};
	}
	if (!query) return { outfits, shops: [] };
	return {
		outfits: searchOutfits(outfits, words, lang),
		shops: searchLenders(lenders ?? [], words, lang),
	};
}

function pageText(lang: Lang, page: OutfitPage) {
	const text = t(lang);
	const occasion = occasionFor(page);
	if (occasion) return text.occasions[occasion];
	if (page === "clothes" || page === "jewellery") return text.pages[page];
	return { title: text.search, description: text.intro };
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin, page, query } = loaderData;
	const { outfits, shops } = resultsFor(
		page,
		query,
		lang,
		loaderData.outfits,
		loaderData.lenders,
	);
	const { title, description } = pageText(lang, page);
	const enough = occasionFor(page)
		? outfits.length >= 6
		: outfits.length > 0 || !!shops?.length;
	return pageMeta({
		origin,
		lang,
		path: outfitPaths[page],
		title: `${title} | House of Sohala`,
		description,
		hidden: page === "search" || !enough,
	});
}

export default function Outfits({ loaderData }: Route.ComponentProps) {
	const { lang, page, query } = loaderData;
	const catalog = useCatalog(loaderData);
	const { outfits, shops } = resultsFor(
		page,
		query,
		lang,
		catalog.outfits,
		catalog.lenders,
	);
	const [filters, setFilters] = useState(noFilters);
	const { person, change } = usePreferences();
	const text = t(lang);
	const occasion = occasionFor(page);
	const otherPerson = person === "her" ? "him" : "her";
	const forPerson = outfits.filter((outfit) => isFor(outfit, person));
	const shown = forPerson.filter((outfit) => fitsFilters(outfit, filters));
	const filteredOut = shown.length === 0 && forPerson.length > 0;
	const shownShops = shops?.filter((shop) => serves(shop, person));
	const empty = shown.length === 0 && !shownShops?.length;

	const choice = (
		<Choice
			label={text.who}
			options={people}
			names={text}
			icons={personIcons}
			value={person}
			onChange={(value) => change({ person: value })}
		/>
	);
	const chips = (["search", "clothes", "jewellery"] as const).map((name) => ({
		name: name === "search" ? text.all : text[name],
		path: outfitPaths[name],
		active: name === page,
	}));

	return (
		<>
			{occasion ? (
				<>
					<PageTitle
						lang={lang}
						title={text.occasions[occasion].heading}
						backTo="/"
					/>
					<div className="flex flex-col items-start gap-4 px-4 pb-4 lg:px-6">
						<p className="text-muted">{text.occasions[occasion].description}</p>
						{choice}
					</div>
				</>
			) : (
				<>
					<h1 className="sr-only">{pageText(lang, page).title}</h1>
					<div className="flex max-w-2xl items-center gap-2 px-4 pt-4 lg:px-6">
						<div className="min-w-0 grow">
							<SearchBox
								key={query}
								lang={lang}
								outfits={catalog.outfits}
								lenders={catalog.lenders ?? []}
								value={query}
							/>
						</div>
						<FilterButton
							lang={lang}
							outfits={forPerson}
							filters={filters}
							onChange={setFilters}
						/>
					</div>
					<div
						data-no-swipe
						className="flex touch-pan-x touch-pan-y gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] lg:px-6"
					>
						{choice}
						<ChipLinks chips={chips} lang={lang} />
					</div>
				</>
			)}
			<div className="flex flex-col gap-6 px-4 pt-2 pb-6 lg:px-6">
				{shown.length > 0 && <OutfitGrid outfits={shown} lang={lang} />}
				{filteredOut && (
					<>
						<p className="text-muted">
							{say(lang, "No outfits match these filters")}
						</p>
						<Actions>
							<Button variant="main" onClick={() => setFilters(noFilters)}>
								{say(lang, "Clear all")}
							</Button>
						</Actions>
					</>
				)}
				{forPerson.length === 0 && (!query || empty) && (
					<p className="text-muted">{query ? text.noMatch : text.noOutfits}</p>
				)}
				{forPerson.length === 0 && outfits.length > 0 && (
					<div className="flex justify-end">
						<Button
							variant="main"
							onClick={() => change({ person: otherPerson })}
						>
							{text.seeFor[otherPerson]}
						</Button>
					</div>
				)}
				{!!shownShops?.length && (
					<section>
						<h2 className="text-lg">{text.storesAndArtists}</h2>
						<VendorList lenders={shownShops} lang={lang} person={person} />
					</section>
				)}
				{!shops && <LoadFailed lang={lang} />}
			</div>
		</>
	);
}
