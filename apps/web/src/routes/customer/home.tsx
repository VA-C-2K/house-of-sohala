import { occasions } from "@sohala/shared";
import { Link } from "react-router";
import heroHer from "~/assets/hero-her.webp";
import heroHim from "~/assets/hero-him.webp";
import { OutfitCard } from "~/components/customer/outfit-card";
import { PhotoTile } from "~/components/customer/photo-tile";
import { SearchBox } from "~/components/customer/search-box";
import { VendorList } from "~/components/customer/vendor-list";
import { Choice, personIcons } from "~/components/ui/choice";
import { useCatalog } from "~/hooks/use-catalog";
import { getCatalog } from "~/lib/api.server";
import {
	categoriesFor,
	categoryPaths,
	categoryPhotos,
	isFor,
	occasionPhotos,
	serves,
} from "~/lib/categories";
import { getLang, localePath, rupees, t } from "~/lib/i18n";
import { outfitPaths } from "~/lib/paths";
import { people, usePreferences } from "~/lib/preferences";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/home";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const { outfits, lenders } = await getCatalog(context);
	return {
		lang: getLang(params.lang) ?? "en",
		origin: new URL(request.url).origin,
		outfits,
		lenders,
	};
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin } = loaderData;
	const text = t(lang);
	return pageMeta({
		origin,
		lang,
		path: "/",
		title: `House of Sohala: ${text.homeTitle}`,
		description: text.homeDescription,
		site: true,
	});
}

export default function Home({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	const { outfits, lenders } = useCatalog(loaderData);
	const { person, change } = usePreferences();
	const text = t(lang);
	const categories = categoriesFor(person);
	const recent = outfits.filter((outfit) => isFor(outfit, person));
	const clothes = recent.filter((outfit) => outfit.category === "clothes");
	const lowest = Math.min(...clothes.map((outfit) => outfit.price));
	const shopCount = new Set(outfits.map((outfit) => outfit.lender.id)).size;
	const nearby = (lenders ?? [])
		.filter((lender) => serves(lender, person))
		.slice(0, 4);

	return (
		<>
			<section className="relative bg-photo">
				<img
					src={person === "her" ? heroHer : heroHim}
					alt=""
					width={640}
					height={693}
					fetchPriority="high"
					className="absolute top-0 end-0 h-full w-[52%] object-cover object-left-top lg:end-24 lg:w-96"
				/>
				<div className="relative flex min-h-80 flex-col items-start justify-between gap-6 px-4 py-6 lg:min-h-72 lg:justify-center lg:px-6">
					<div className="flex w-[52%] flex-col gap-2 lg:w-auto">
						<h1 className="text-xl">
							{clothes.length > 0
								? text.heroPrice(rupees(lowest))
								: text.tagline}
						</h1>
						<p className="text-muted">
							{clothes.length > 0 ? text.tagline : text.intro}
						</p>
					</div>
					<div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
						<p className="font-bold">{text.who}</p>
						<Choice
							label={text.who}
							options={people}
							names={text}
							icons={personIcons}
							value={person}
							onChange={(value) => change({ person: value })}
						/>
					</div>
					<div className="w-full max-w-xl">
						<SearchBox lang={lang} outfits={outfits} lenders={lenders ?? []} />
					</div>
				</div>
			</section>

			<div className="flex flex-col gap-6 px-4 py-6 lg:px-6">
				{outfits.length > 0 && (
					<Link
						to={localePath(lang, "/stores")}
						viewTransition
						className="press flex items-center gap-4"
					>
						<span className="flex -space-x-4">
							{recent.slice(0, 3).map((outfit) => (
								<img
									key={outfit.id}
									src={outfit.photos[0]}
									alt=""
									width={40}
									height={40}
									className="size-10 rounded-full bg-photo object-cover ring-2 ring-page"
								/>
							))}
						</span>
						<span>
							<b className="block">{text.proof(outfits.length, shopCount)}</b>
							<span className="block text-muted text-sm">{text.approved}</span>
						</span>
					</Link>
				)}
				<div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
					{categories.map((category) => (
						<PhotoTile
							key={category}
							lang={lang}
							to={categoryPaths[category]}
							photo={categoryPhotos[person][category]}
							name={text[category]}
							className="first:col-span-2 lg:first:col-span-1"
							photoClass="h-28 lg:h-44"
						/>
					))}
				</div>

				<section>
					<h2 className="text-lg">{text.dressFor}</h2>
					<ul data-no-swipe className="scroll-row mt-2 lg:mx-0 lg:px-0">
						{occasions.map((occasion) => (
							<li
								key={occasion}
								className="w-[10rem] shrink-0 transition-[flex-grow] duration-280 ease-out lg:w-0 lg:flex-1 lg:hover:flex-[1.8]"
							>
								<PhotoTile
									lang={lang}
									to={outfitPaths[occasion]}
									photo={occasionPhotos[occasion]}
									name={text.occasions[occasion].name}
								/>
							</li>
						))}
					</ul>
				</section>

				{recent.length > 0 && (
					<section>
						<h2 className="text-lg">{text.recentlyAdded}</h2>
						<ul data-no-swipe className="scroll-row mt-2">
							{recent.map((outfit) => (
								<li key={outfit.id} className="w-40 shrink-0">
									<OutfitCard outfit={outfit} lang={lang} />
								</li>
							))}
						</ul>
					</section>
				)}

				{nearby.length > 0 && (
					<section>
						<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
							<h2 className="text-lg">{text.storesAndArtists}</h2>
							<Link
								to={localePath(lang, "/stores")}
								viewTransition
								className="press flex min-h-12 items-center whitespace-nowrap text-sm"
							>
								<span className="drawn-line">{text.seeAll}</span>
							</Link>
						</div>
						<VendorList lenders={nearby} lang={lang} person={person} />
					</section>
				)}
			</div>
		</>
	);
}
