import type { ShouldRevalidateFunctionArgs } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { Photo } from "~/components/common/photo";
import { SampleTag } from "~/components/common/sample-tag";
import { ContactBar } from "~/components/customer/contact-bar";
import { FeedbackSection } from "~/components/customer/feedback";
import { HiddenNote } from "~/components/customer/hidden-note";
import { LikeButton } from "~/components/customer/like-button";
import { LiveChoices } from "~/components/customer/live-choices";
import { VendorList } from "~/components/customer/vendor-list";
import { Verified } from "~/components/customer/verified";
import { useTilt } from "~/hooks/use-tilt";
import { useView } from "~/hooks/use-view";
import { getOutfit } from "~/lib/api.server";
import { getLang, rupees, say, t } from "~/lib/i18n";
import { idFrom, outfitPath } from "~/lib/paths";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/outfit";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	return {
		lang: getLang(params.lang) ?? "en",
		origin: new URL(request.url).origin,
		...(await getOutfit(context, idFrom(params.slug))),
	};
}

export function shouldRevalidate({
	currentUrl,
	nextUrl,
	defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
	return currentUrl.pathname !== nextUrl.pathname && defaultShouldRevalidate;
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin, outfit } = loaderData;
	const text = t(lang);
	return pageMeta({
		origin,
		lang,
		path: outfitPath(outfit),
		title: `${outfit.name}, ${rupees(outfit.price)} ${text.perDay} | House of Sohala`,
		description: `${outfit.name}, ${outfit.lender.name}. ${text.pages[outfit.category].title}.`,
	});
}

export default function Outfit({ loaderData }: Route.ComponentProps) {
	const { lang, outfit, feedback, rating } = loaderData;
	const tilt = useTilt();
	useView({ listingId: outfit.id });
	const text = t(lang);
	const { hidden } = outfit.lender;
	const facts = [
		[
			text.category,
			`${outfit.type ? say(lang, outfit.type) : text[outfit.category]}, ${text.forWhom[outfit.person]}`,
		],
		[text.sizes, outfit.sizes.join(", ") || text.freeSize],
		...(outfit.included.length > 0
			? [
					[
						say(lang, "Pieces in the set"),
						outfit.included.map((name) => say(lang, name)).join(", "),
					],
				]
			: []),
		...(outfit.colour ? [[text.colour, say(lang, outfit.colour)]] : []),
		...(outfit.occasions.length > 0
			? [
					[
						text.occasion,
						outfit.occasions
							.map((name) => text.occasions[name].name)
							.join(", "),
					],
				]
			: []),
	];

	return (
		<>
			<PageTitle lang={lang} title={outfit.name} backTo="/categories">
				<LikeButton kind="listings" id={outfit.id} name={outfit.name} />
			</PageTitle>
			{outfit.isDemo && (
				<p className="px-4 lg:px-6">
					<SampleTag lang={lang} />
				</p>
			)}
			{hidden && <HiddenNote />}
			<div className="grid grid-cols-1 gap-6 pb-40 lg:grid-cols-2 lg:px-6">
				<div
					data-no-swipe
					{...tilt}
					className={`tilt flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden touch-pan-y [scrollbar-width:none] ${outfit.photos.length > 1 ? "touch-pan-x" : ""}`}
				>
					{(outfit.photos.length > 0 ? outfit.photos : [""]).map(
						(photo, index, photos) => (
							<Photo
								key={photo}
								shape="stage"
								style={{
									viewTransitionName: index === 0 ? "photo" : undefined,
								}}
								src={photo}
								alt={
									photos.length > 1
										? `${outfit.name}, ${index + 1}/${photos.length}`
										: outfit.name
								}
							/>
						),
					)}
				</div>
				<div className="flex flex-col gap-4 px-4 lg:px-0">
					<div className="flex flex-wrap items-baseline gap-2">
						<b className="text-xl">{rupees(outfit.price)}</b>
						<span className="text-muted">{text.perDay}</span>
						{outfit.worth && (
							<span className="ms-auto text-muted">
								{text.worth(rupees(outfit.worth))}
							</span>
						)}
					</div>
					<LiveChoices listing={outfit} />
					<Verified lang={lang} />
					<dl className="facts">
						{facts.map(([name, value]) => (
							<div key={name} className="contents">
								<dt>{name}</dt>
								<dd>{value}</dd>
							</div>
						))}
					</dl>
					{outfit.deposit !== null && (
						<section>
							<h2 className="text-lg">{text.deposit}</h2>
							<p className="mt-2 text-muted text-sm">
								{text.depositText(rupees(outfit.deposit))}
							</p>
						</section>
					)}
					{outfit.note && <p className="text-sm">{outfit.note}</p>}
					<section>
						<h2 className="text-lg">{text.shop}</h2>
						<VendorList
							lenders={[outfit.lender]}
							lang={lang}
							person={outfit.person === "him" ? "him" : "her"}
						/>
					</section>
					<FeedbackSection
						kind="listings"
						target={outfit.id}
						name={outfit.name}
						lang={lang}
						items={feedback}
						rating={rating}
					/>
				</div>
			</div>
			{!hidden && <ContactBar lenderId={outfit.lender.id} listing={outfit} />}
		</>
	);
}
