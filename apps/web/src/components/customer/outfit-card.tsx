import { Link, useViewTransitionState } from "react-router";
import { Photo } from "~/components/common/photo";
import { SampleTag } from "~/components/common/sample-tag";
import { LikeButton } from "~/components/customer/like-button";
import type { Listing } from "~/lib/catalog";
import { type Lang, localePath, rupees, t } from "~/lib/i18n";
import { outfitPath } from "~/lib/paths";

export function OutfitCard({ outfit, lang }: { outfit: Listing; lang: Lang }) {
	const text = t(lang);
	const path = localePath(lang, outfitPath(outfit));
	const isOpening = useViewTransitionState(path);
	return (
		<div className="relative">
			<Link to={path} viewTransition className="press block">
				<Photo
					shape="card"
					src={outfit.photos[0]}
					loading="lazy"
					style={{ viewTransitionName: isOpening ? "photo" : undefined }}
				/>
				<p className="mt-2 line-clamp-2 text-sm">
					{outfit.name}
					{outfit.isDemo && <SampleTag lang={lang} />}
				</p>
				<p className="text-sm">
					<b>{rupees(outfit.price)}</b>{" "}
					<span className="text-muted">{text.perDay}</span>
				</p>
				{outfit.worth && (
					<p className="text-muted text-sm">
						{text.worth(rupees(outfit.worth))}
					</p>
				)}
				<p className="text-muted text-sm">{outfit.lender.name}</p>
			</Link>
			<div className="absolute end-0 top-0">
				<LikeButton kind="listings" id={outfit.id} name={outfit.name} onPhoto />
			</div>
		</div>
	);
}

type OutfitGridProps = { outfits: Listing[]; lang: Lang };

export function OutfitGrid({ outfits, lang }: OutfitGridProps) {
	return (
		<ul className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-4">
			{outfits.map((outfit) => (
				<li key={outfit.id}>
					<OutfitCard outfit={outfit} lang={lang} />
				</li>
			))}
		</ul>
	);
}
