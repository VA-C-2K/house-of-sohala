import { useState } from "react";
import { Link } from "react-router";
import { bookingTitle } from "~/components/common/booking-facts";
import { GoogleButton } from "~/components/common/google-button";
import { PageTitle } from "~/components/common/page-title";
import { BookingRow } from "~/components/customer/booking-row";
import {
	BookingSheet,
	type BookingView,
} from "~/components/customer/booking-sheet";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { useMaybeStore, useSay, useStore } from "~/store/store";
import type { Answer, Booking } from "~/store/types";
import type { Route } from "./+types/bookings";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("My bookings");

const openStatuses = [
	"New",
	"Waiting",
	"Accepted",
	"Confirmed",
	"Date change requested",
	"Cancellation under review",
];

export default function Page({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	const say = useSay();
	if (useMaybeStore()) return <Bookings lang={lang} />;
	return (
		<>
			<PageTitle lang={lang} title={say("My bookings")} backTo="/account" />
			<div className="flex max-w-xl flex-col gap-4 px-4 lg:px-6">
				<b>{say("Sign in to see your bookings")}</b>
				<Actions>
					<GoogleButton />
				</Actions>
			</div>
		</>
	);
}

function Bookings({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const act = useAction();
	const [open, setOpen] = useState<{ ref: string; view: BookingView }>();
	const asking = state.bookings.filter(({ question }) => question);
	const rest = state.bookings.filter(({ question }) => !question);
	const groups = [
		{
			title: "Coming up",
			list: rest.filter(({ status }) => openStatuses.includes(status)),
		},
		{
			title: "Past",
			list: rest.filter(({ status }) => !openStatuses.includes(status)),
		},
	];

	async function giveAnswer({ ref, question }: Booking, answer: Answer) {
		const opensReview = question === "booked" && answer === "yes";
		const next = await act.run(
			{ type: "answer", ref, answer },
			{ note: opensReview ? undefined : say("Thank you") },
		);
		if (next && opensReview) setOpen({ ref, view: "review" });
		return !!next;
	}

	return (
		<>
			<PageTitle lang={lang} title={say("My bookings")} backTo="/account" />
			<div className="max-w-xl px-4 lg:px-6 empty:hidden">
				<ActionStatus error={act.error} note={act.note} />
			</div>
			<div className="flex flex-col gap-6 px-4 lg:px-6">
				{!state.name ? (
					<div className="flex max-w-xl flex-col gap-4">
						<b>{say("Sign in to see your bookings")}</b>
						<Actions>
							<GoogleButton />
						</Actions>
					</div>
				) : (
					<>
						{state.bookings.length === 0 && (
							<div className="flex flex-col gap-4">
								<p className="text-muted">{say("No bookings yet.")}</p>
								<Actions>
									<Link
										to={localePath(lang, "/search")}
										className={buttonVariants({ variant: "main" })}
									>
										{say("Find outfits")}
									</Link>
								</Actions>
							</div>
						)}
						{asking.length > 0 && (
							<section>
								<h2 className="text-lg">{say("Needs your answer")}</h2>
								<ul className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
									{asking.map((booking) => (
										<li key={booking.ref} className="border-line border-b pb-4">
											<BookingRow
												booking={booking}
												onOpen={() =>
													setOpen({ ref: booking.ref, view: "details" })
												}
											/>
											<p className="pb-2">
												{booking.question === "booked"
													? say("Did you book {name}?", {
															name: bookingTitle(booking),
														})
													: say("Did this booking really get cancelled?")}
											</p>
											<Actions>
												<Button onClick={() => giveAnswer(booking, "no")}>
													{say("No")}
												</Button>
												<Button onClick={() => giveAnswer(booking, "yes")}>
													{say("Yes")}
												</Button>
											</Actions>
										</li>
									))}
								</ul>
							</section>
						)}
						{groups.map(
							({ title, list }) =>
								list.length > 0 && (
									<section key={title}>
										<h2 className="text-lg">{say(title)}</h2>
										<ul className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
											{list.map((booking) => (
												<li key={booking.ref} className="border-line border-b">
													<BookingRow
														booking={booking}
														onOpen={() =>
															setOpen({ ref: booking.ref, view: "details" })
														}
													/>
												</li>
											))}
										</ul>
									</section>
								),
						)}
					</>
				)}
			</div>
			{open && (
				<BookingSheet
					key={open.ref + open.view}
					bookingRef={open.ref}
					lang={lang}
					startView={open.view}
					onClose={() => setOpen(undefined)}
				/>
			)}
		</>
	);
}
