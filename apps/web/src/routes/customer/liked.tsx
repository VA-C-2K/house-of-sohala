import { useEffect, useState } from "react";
import { Link } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { OutfitGrid } from "~/components/customer/outfit-card";
import { VendorList } from "~/components/customer/vendor-list";
import { buttonVariants } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { useLikes } from "~/hooks/use-likes";
import { getCatalog } from "~/lib/api.server";
import type { Lender, Listing } from "~/lib/catalog";
import type { Lang } from "~/lib/i18n";
import { getLang, localePath } from "~/lib/i18n";
import { hiddenMeta } from "~/lib/page";
import { usePreferences } from "~/lib/preferences";
import { useSay } from "~/store/store";
import type { Liked as LikedIds } from "~/store/types";
import type { Route } from "./+types/liked";

export async function loader({ params, context }: Route.LoaderArgs) {
	const { outfits, lenders } = await getCatalog(context);
	return {
		lang: getLang(params.lang) ?? "en",
		outfits,
		lenders: lenders ?? [],
	};
}
export const meta = () => hiddenMeta("Liked");

const skeleton = "block animate-pulse rounded-sm bg-pill";
const placeholders = ["a", "b", "c", "d"];

export default function Liked({ loaderData }: Route.ComponentProps) {
	const { lang, outfits, lenders } = loaderData;
	const { listings, businesses, isLoaded } = useLikes();
	return (
		<LikedView
			lang={lang}
			liked={{ listings, shops: businesses }}
			isLoaded={isLoaded}
			listings={outfits}
			lenders={lenders}
		/>
	);
}

type LikedViewProps = {
	lang: Lang;
	liked: LikedIds;
	isLoaded: boolean;
	listings: Listing[];
	lenders: Lender[];
};

function LikedView({
	lang,
	liked,
	isLoaded,
	listings: allListings,
	lenders: allLenders,
}: LikedViewProps) {
	const say = useSay();
	const { person } = usePreferences();
	const [isMounted, setIsMounted] = useState(false);
	const [seen, setSeen] = useState<LikedIds>({ listings: [], shops: [] });
	const isReady = isMounted && isLoaded;

	useEffect(() => {
		setIsMounted(true);
		setSeen((old) => ({
			listings: [...new Set([...old.listings, ...liked.listings])],
			shops: [...new Set([...old.shops, ...liked.shops])],
		}));
	}, [liked]);

	const listingIds = [...new Set([...seen.listings, ...liked.listings])];
	const shopIds = [...new Set([...seen.shops, ...liked.shops])];
	const outfits = listingIds.flatMap((id) =>
		allListings.filter((item) => item.id === id),
	);
	const shops = shopIds.flatMap((id) =>
		allLenders.filter((item) => item.id === id),
	);

	return (
		<>
			<PageTitle lang={lang} title={say("Liked")} backTo="/account" />
			<div className="flex flex-col gap-6 px-4 pb-40 lg:px-6">
				{!isReady && (
					<ul className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-4">
						{placeholders.map((key) => (
							<li key={key}>
								<span className={`${skeleton} aspect-3/4 w-full`} />
								<span className={`${skeleton} mt-2 h-4 w-2/3`} />
							</li>
						))}
					</ul>
				)}
				{isReady && outfits.length + shops.length === 0 && (
					<div className="flex max-w-md flex-col items-start gap-4 py-8">
						<Icon name="heart" />
						<h2 className="text-lg">{say("Nothing liked yet")}</h2>
						<p className="text-muted">
							{say(
								"Tap the heart on an outfit, shop or artist to keep it here.",
							)}
						</p>
						<Link
							to={localePath(lang, "/categories")}
							viewTransition
							className={buttonVariants({ variant: "main" })}
						>
							{say("Browse outfits")}
						</Link>
					</div>
				)}
				{isReady && outfits.length > 0 && (
					<section>
						<h2 className="mb-2 text-lg">{say("Outfits")}</h2>
						<OutfitGrid outfits={outfits} lang={lang} />
					</section>
				)}
				{isReady && shops.length > 0 && (
					<section>
						<h2 className="mb-2 text-lg">{say("Shops and artists")}</h2>
						<VendorList lenders={shops} lang={lang} person={person} />
					</section>
				)}
			</div>
		</>
	);
}
