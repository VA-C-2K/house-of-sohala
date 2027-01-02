import type { ShouldRevalidateFunctionArgs } from "react-router";
import googleMapsLogo from "~/assets/google-maps.svg";
import instagramLogo from "~/assets/instagram.svg";
import { PageTitle } from "~/components/common/page-title";
import { Photo } from "~/components/common/photo";
import { SampleTag } from "~/components/common/sample-tag";
import { ArtistTime } from "~/components/customer/artist-time";
import { ContactBar } from "~/components/customer/contact-bar";
import { FeedbackSection, ReviewList } from "~/components/customer/feedback";
import { HiddenNote } from "~/components/customer/hidden-note";
import { LikeButton } from "~/components/customer/like-button";
import { OutfitGrid } from "~/components/customer/outfit-card";
import { Verified } from "~/components/customer/verified";
import { WorkPhotos } from "~/components/customer/work-photos";
import { Badge } from "~/components/ui/badge";
import { Choice, personIcons } from "~/components/ui/choice";
import { Icon } from "~/components/ui/icon";
import { useEventDate } from "~/hooks/use-event-date";
import { useView } from "~/hooks/use-view";
import { getLenderPage } from "~/lib/api.server";
import type { Lender, Listing } from "~/lib/catalog";
import { categoriesOf, isFor, smallPhotos } from "~/lib/categories";
import { getLang, type Lang, rupees, say, t } from "~/lib/i18n";
import { idFrom, shopPath } from "~/lib/paths";
import { people, usePreferences } from "~/lib/preferences";
import { pageMeta } from "~/lib/seo";
import { dateOf, longDate } from "~/store/dates";
import { isService } from "~/store/rules";
import type { Route } from "./+types/shop";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const id = idFrom(params.slug);
	const {
		lender: shop,
		listings,
		feedback,
		reviews,
		rating,
	} = await getLenderPage(context, id);
	return {
		lang: getLang(params.lang) ?? "en",
		origin: new URL(request.url).origin,
		shop,
		outfits: listings.filter(({ category }) => !isService(category)),
		packages: listings.filter(({ category }) => isService(category)),
		feedback,
		reviews: reviews ?? [],
		rating,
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
	const { lang, origin, shop } = loaderData;
	const page = t(lang).pages[categoriesOf(shop)[0] ?? "stores"];
	return pageMeta({
		origin,
		lang,
		path: shopPath(shop),
		title: `${shop.name}, ${shop.area} | House of Sohala`,
		description: `${shop.name}, ${shop.area}. ${page.title}.`,
	});
}

export default function Shop({ loaderData }: Route.ComponentProps) {
	const { lang, shop, outfits, packages, feedback, reviews, rating } =
		loaderData;
	const preferences = usePreferences();
	useView({ lenderId: shop.id });
	const { packageId } = useEventDate();
	const text = t(lang);
	const artist = shop.kind !== "shop";
	const [category = "clothes"] = categoriesOf(shop);
	const served = people.filter((name) =>
		outfits.some((outfit) => isFor(outfit, name)),
	);
	const person =
		served.find((name) => name === preferences.person) ??
		served[0] ??
		preferences.person;
	const shown = outfits.filter((outfit) => isFor(outfit, person));
	const cover =
		shop.cover ?? smallPhotos.her[category] ?? smallPhotos.him[category] ?? "";
	const photos = shop.photos.length > 0 ? shop.photos : [cover];

	return (
		<>
			<PageTitle lang={lang} title={shop.name} backTo="/categories">
				<LikeButton kind="shops" id={shop.id} name={shop.name} />
			</PageTitle>
			{shop.isDemo && (
				<p className="px-4 lg:px-6">
					<SampleTag lang={lang} />
				</p>
			)}
			{shop.hidden && <HiddenNote />}
			{artist && !shop.hidden && (
				<ContactBar
					lenderId={shop.id}
					lenderName={shop.name}
					isArtist
					listing={packages.find(({ id }) => id === packageId)}
				/>
			)}
			<div className="grid grid-cols-1 items-start gap-6 px-4 pb-40 lg:grid-cols-[1fr_2fr] lg:px-6">
				<div className="flex flex-col gap-4">
					{!artist && <Photo shape="cover" src={cover} />}
					<ShopFacts shop={shop} lang={lang} count={outfits.length} />
					{artist && <ArtistTime lenderId={shop.id} />}
					{packages.length > 0 && !shop.hidden && (
						<Packages packages={packages} lang={lang} />
					)}
					<ReviewList reviews={reviews} />
					<FeedbackSection
						kind="shops"
						target={shop.id}
						name={shop.name}
						lang={lang}
						items={feedback}
						rating={rating}
					/>
				</div>
				{artist ? (
					<div className="order-first lg:order-last">
						<WorkPhotos shop={shop} photos={photos} lang={lang} />
					</div>
				) : (
					<div className="flex flex-col items-start gap-4">
						{served.length > 1 && (
							<Choice
								label={text.who}
								options={people}
								names={text}
								icons={personIcons}
								value={person}
								onChange={(value) => preferences.change({ person: value })}
							/>
						)}
						{shown.length > 0 && !shop.hidden ? (
							<OutfitGrid outfits={shown} lang={lang} />
						) : (
							<p className="text-muted">{text.noOutfits}</p>
						)}
					</div>
				)}
			</div>
		</>
	);
}

type ShopFactsProps = { shop: Lender; lang: Lang; count: number };

function ShopFacts({ shop, lang, count }: ShopFactsProps) {
	const text = t(lang);
	const { rating, review, profile, styles } = shop;
	const { team, travelKm, years, instagram } = profile;
	const facts = [
		["Team", team && say(lang, "{count} people", { count: team })],
		["Travels", travelKm && say(lang, "Up to {count} km", { count: travelKm })],
		["Opening hours", profile.hours],
	].filter(([, value]) => value);

	return (
		<>
			<div className="flex flex-wrap items-center gap-2">
				<Verified lang={lang} />
				{categoriesOf(shop).map((name) => (
					<Badge key={name}>{text[name]}</Badge>
				))}
				{!!years && <Badge>{text.years(years)}</Badge>}
				{count > 0 && (
					<Badge>
						{say(lang, count === 1 ? "1 item" : "{count} items", { count })}
					</Badge>
				)}
			</div>
			<div className="flex items-start gap-2">
				<Icon name="pin" />
				<div>
					<p>{shop.address || say(lang, shop.area)}</p>
					{shop.approvedAt && (
						<p className="text-muted text-sm">
							{say(lang, "Approved by an admin on {date}.", {
								date: longDate(dateOf(Date.parse(shop.approvedAt)), (name) =>
									say(lang, name),
								),
							})}
						</p>
					)}
				</div>
			</div>
			{profile.about && <p className="text-sm">{profile.about}</p>}
			{instagram && !shop.instagramPhotos && (
				<a
					href={`https://www.instagram.com/${instagram}`}
					target="_blank"
					rel="noreferrer"
					className="press flex min-h-12 items-center gap-2 self-start text-sm"
				>
					<img src={instagramLogo} alt="" width={24} height={24} />
					<span className="drawn-line">{instagram}</span>
				</a>
			)}
			{profile.mapsLink && (
				<a
					href={profile.mapsLink}
					target="_blank"
					rel="noreferrer"
					className="press flex min-h-12 items-center gap-2 self-start text-sm"
				>
					<img src={googleMapsLogo} alt="" width={24} height={24} />
					<span className="drawn-line">{say(lang, "Directions")}</span>
				</a>
			)}
			{styles.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{styles.map((style) => (
						<Badge key={style}>{say(lang, style)}</Badge>
					))}
				</div>
			)}
			{facts.length > 0 && (
				<dl className="facts">
					{facts.map(([name, value]) => (
						<div key={name} className="contents">
							<dt>{say(lang, String(name))}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>
			)}
			{rating && (
				<p className="flex items-center gap-2">
					<Icon name="star" />
					<b>{rating.stars.toFixed(1)}</b>
					<span className="text-muted text-sm">
						{say(lang, "{count} verified reviews", { count: rating.count })}
					</span>
				</p>
			)}
			{review && (
				<div className="text-sm">
					<p className="text-muted">{review.name}</p>
					<p>{review.text}</p>
				</div>
			)}
		</>
	);
}

type PackagesProps = { packages: Listing[]; lang: Lang };

function Packages({ packages, lang }: PackagesProps) {
	const text = t(lang);
	const { packageId, choose } = useEventDate();
	return (
		<section>
			<h2 className="text-lg">{text.packages}</h2>
			<ul>
				{packages.map((item) => {
					return (
						<li key={item.id} className="border-line border-b">
							<label className="flex min-h-12 cursor-pointer items-center gap-4 py-4">
								<input
									type="radio"
									name="package"
									className="size-6 shrink-0 accent-current"
									checked={packageId === item.id}
									onChange={() => choose({ package: item.id })}
								/>
								<div className="min-w-0 grow">
									<p className="font-bold">{item.name}</p>
									<p className="text-muted text-sm">
										{item.included.map((name) => say(lang, name)).join(", ")}
									</p>
									{item.note && <p className="text-sm">{item.note}</p>}
								</div>
								<p className="shrink-0">{text.from(rupees(item.price))}</p>
							</label>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
