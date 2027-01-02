import type { EnquiryResult } from "@sohala/shared";
import { useState } from "react";
import { Link } from "react-router";
import { DateRangeSheet } from "~/components/common/date-range";
import { GoogleButton } from "~/components/common/google-button";
import { PageTitle } from "~/components/common/page-title";
import { Photo } from "~/components/common/photo";
import { PhoneSheet } from "~/components/customer/contact-bar";
import {
	Actions,
	Button,
	buttonVariants,
	IconButton,
} from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { problemOf, send, skipped, useProfile } from "~/hooks/use-customer";
import { useEventDate } from "~/hooks/use-event-date";
import { getCatalog } from "~/lib/api.server";
import { getLang, localePath, rupees } from "~/lib/i18n";
import { hiddenMeta } from "~/lib/page";
import { outfitPath } from "~/lib/paths";
import { addDays, rangeText } from "~/store/dates";
import { useSay } from "~/store/store";
import type { Route } from "./+types/cart";

export async function loader({ params, context }: Route.LoaderArgs) {
	const { outfits } = await getCatalog(context);
	return { lang: getLang(params.lang) ?? "en", outfits };
}
export const meta = () => hiddenMeta("Your list");

export default function Cart({ loaderData }: Route.ComponentProps) {
	const { lang, outfits } = loaderData;
	const say = useSay();
	const { me, save } = useProfile();
	const { date, days, time, choose } = useEventDate();
	const [picking, setPicking] = useState(false);
	const [askPhone, setAskPhone] = useState(false);
	const [waiting, setWaiting] = useState(false);
	const [problem, setProblem] = useState("");
	const [result, setResult] = useState<EnquiryResult | null>(null);

	if (me === undefined) return null;
	if (me === null) {
		return (
			<>
				<PageTitle lang={lang} title={say("Your list")} backTo="/categories" />
				<div className="flex flex-col gap-4 px-4 py-4 lg:px-6">
					<b>{say("Sign in to keep a list")}</b>
					<Actions>
						<GoogleButton />
					</Actions>
				</div>
			</>
		);
	}

	const lines = me.cart.flatMap((item) => {
		const outfit = outfits.find(({ id }) => id === item.listingId);
		return outfit ? [{ ...item, outfit }] : [];
	});

	async function remove(index: number) {
		const failed = await save({
			cart: me?.cart.filter((_, at) => at !== index),
		});
		setProblem(failed ? say(failed) : "");
	}

	async function sendAll() {
		if (!me) return;
		if (!date) return setProblem(say("Choose your dates first."));
		if (!me.phone) return setAskPhone(true);
		setWaiting(true);
		const response = await send("enquiry", "POST", {
			date,
			days,
			...(time && { time }),
			items: me.cart,
		});
		setWaiting(false);
		if (!response.ok) return setProblem(say(await problemOf(response)));
		setProblem("");
		const found = await response.json<EnquiryResult>();
		setResult(found);
		const sent = found.sent.flatMap(({ listingIds }) => listingIds);
		if (sent.length > 0) {
			await save({
				cart: me.cart.filter(({ listingId }) => !sent.includes(listingId)),
			});
		}
	}

	return (
		<>
			<PageTitle lang={lang} title={say("Your list")} backTo="/categories" />
			<div className="flex max-w-2xl flex-col gap-4 px-4 pb-40 lg:px-6">
				{lines.length === 0 && (
					<p className="text-muted">{say("Your list is empty.")}</p>
				)}
				<ul>
					{lines.map(({ outfit, size }, index) => (
						<li
							key={`${outfit.id}-${size}`}
							className="flex items-center gap-4 border-line border-b py-2"
						>
							<Link
								to={localePath(lang, outfitPath(outfit))}
								className="press flex min-w-0 grow items-center gap-4"
							>
								<span className="w-16 shrink-0">
									<Photo shape="card" src={outfit.photos[0]} loading="lazy" />
								</span>
								<span className="min-w-0 text-sm">
									<b className="block">{outfit.name}</b>
									<span className="text-muted">
										{size && `${size}, `}
										{rupees(outfit.price * days)}
									</span>
								</span>
							</Link>
							<IconButton
								label={say("Remove {name}", { name: outfit.name })}
								onClick={() => remove(index)}
							>
								<Icon name="trash" />
							</IconButton>
						</li>
					))}
				</ul>
				{lines.length > 0 && (
					<>
						<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
							<span>{say("Dates")}</span>
							<Button onClick={() => setPicking(true)}>
								<Icon name="cal" />
								{date ? rangeText(date, days, say) : say("Choose")}
							</Button>
						</div>
						<p role="status" className="min-h-6 text-sm">
							{problem}
						</p>
						<Actions>
							<Button variant="main" pending={waiting} onClick={sendAll}>
								{say("Send enquiry")}
							</Button>
						</Actions>
					</>
				)}
				{result && (
					<section className="flex flex-col gap-2 text-sm">
						{result.sent.length > 0 && (
							<p>{say("The shop will reply in your bookings.")}</p>
						)}
						<ul>
							{result.skipped.map(({ listingId, reason }) => (
								<li key={listingId}>
									{outfits.find(({ id }) => id === listingId)?.name}:{" "}
									{say(skipped[reason])}
								</li>
							))}
						</ul>
						{result.sent.length > 0 && (
							<Link
								to={localePath(lang, "/bookings")}
								className={buttonVariants({ variant: "main" })}
							>
								{say("My bookings")}
							</Link>
						)}
					</section>
				)}
			</div>
			{picking && (
				<DateRangeSheet
					from={date}
					to={date && addDays(date, days - 1)}
					canPickTaken
					isTaken={() => false}
					onSave={(from, count) => {
						choose({ date: from, days: count });
						setPicking(false);
					}}
					onClose={() => setPicking(false)}
				/>
			)}
			{askPhone && (
				<PhoneSheet onSave={save} onClose={() => setAskPhone(false)} />
			)}
		</>
	);
}
