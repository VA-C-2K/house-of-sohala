import { useState } from "react";
import { Link } from "react-router";
import { BookingFacts, bookingTitle } from "~/components/common/booking-facts";
import { CancelBooking } from "~/components/common/cancel-booking";
import { ContactLinks } from "~/components/common/contact-links";
import { ActionStatus } from "~/components/ui/action-status";
import { Badge, toneFor } from "~/components/ui/badge";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import { NoteField, TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { shopPath } from "~/lib/paths";
import { clock, hourText, longDate } from "~/store/dates";
import { isFree, isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Booking } from "~/store/types";

export type BookingView =
	"details" | "cancelBooking" | "cancelEnquiry" | "moveDate" | "review";

type BookingSheetProps = {
	bookingRef: string;
	lang: Lang;
	startView: BookingView;
	onClose: () => void;
};

export function BookingSheet(props: BookingSheetProps) {
	const { bookingRef, lang, startView, onClose } = props;
	const { state } = useStore();
	const [view, setView] = useState(startView);
	const booking = state.bookings.find(({ ref }) => ref === bookingRef);
	if (!booking) return null;
	const viewProps = { booking, onClose };

	if (view === "cancelBooking") {
		return (
			<CancelBooking bookingRef={bookingRef} by="customer" onClose={onClose} />
		);
	}
	if (view === "cancelEnquiry") return <CancelEnquiry {...viewProps} />;
	if (view === "moveDate") return <MoveDate {...viewProps} />;
	if (view === "review") return <WriteReview {...viewProps} />;
	return <Details {...viewProps} lang={lang} setView={setView} />;
}

type ViewProps = { booking: Booking; onClose: () => void };

function useMessage(booking: Booking) {
	const { say } = useStore();
	const { status, hold, holdUntil = 0, date, newDate = date } = booking;
	const time = clock(holdUntil, say);
	const replyTime = clock(booking.replyBy ?? 0, say);

	if (booking.answersDiffer) {
		return say("The two answers differ. An admin is checking.");
	}
	if (booking.adminSays) {
		return say(
			booking.adminSays === "yes"
				? "An admin checked this: booked."
				: "An admin checked this: not booked.",
		);
	}
	if (status === "New") {
		if (hold === "on") {
			return say("The piece is held for you until {time}.", { time });
		}
		return say(
			hold === "over"
				? "No piece is held now. You can still message or call the shop."
				: "Message or call to fix the date and price.",
		);
	}
	const messages: Partial<Record<Booking["status"], string>> = {
		Waiting: say("The lender replies by {time}.", { time: replyTime }),
		Accepted: say("The shop accepted. Message or call to fix the price."),
		Declined: say("The lender declined. Choose another lender."),
		Expired: say("No reply in 24 hours. Choose another lender."),
		"Date change requested": say(
			"You asked for {date}. If the lender declines, your date stays the same.",
			{
				date: [
					longDate(newDate, say),
					booking.newTime && hourText(booking.newTime),
				]
					.filter(Boolean)
					.join(", "),
			},
		),
		"Cancellation under review": say("An admin is checking this cancellation."),
	};
	return messages[status];
}

type DetailsProps = ViewProps & {
	lang: Lang;
	setView: (view: BookingView) => void;
};

function Details({ booking, lang, setView, onClose }: DetailsProps) {
	const { state, say } = useStore();
	const act = useAction();
	const message = useMessage(booking);
	const { status, review } = booking;
	const lender = state.lenders.find(({ id }) => id === booking.lenderId);
	const canContact =
		status === "Confirmed" ||
		status === "Date change requested" ||
		((status === "New" || status === "Accepted") && !lender?.hidden);

	return (
		<Sheet title={booking.lenderName} onClose={onClose}>
			<div className="flex items-center gap-2">
				<span className="grow">
					<Badge variant={toneFor(status)}>{say(status)}</Badge>
				</span>
				{canContact && (
					<ContactLinks
						phone={booking.lenderPhone}
						whatsapp={booking.lenderWhatsapp}
						bookingRef={booking.ref}
					/>
				)}
			</div>
			<BookingFacts booking={booking} />
			{booking.cancelReason && (
				<p className="text-muted text-sm">
					{say("Reason")}: {say(booking.cancelReason)}
				</p>
			)}
			{message && <p>{message}</p>}
			{review && (
				<div className="rounded-xl bg-soft p-4 text-sm">
					<p className="flex items-center gap-2">
						<Icon name="star" />
						<b>{say("{count} stars", { count: review.stars })}</b>
					</p>
					{review.text && <p className="mt-2">{review.text}</p>}
					{!review.isPublic && (
						<p className="mt-2 text-muted">
							{say("Your review shows after the booking is confirmed")}
						</p>
					)}
				</div>
			)}
			{lender && (
				<Link
					to={localePath(lang, shopPath(lender))}
					onClick={onClose}
					className="press flex min-h-12 items-center self-end text-sm"
				>
					<span className="drawn-line">{say("View profile")}</span>
				</Link>
			)}
			<Actions>
				{status === "Accepted" && (
					<Button onClick={() => setView("cancelEnquiry")}>
						{say("Cancel enquiry")}
					</Button>
				)}
				{status === "Confirmed" && (
					<>
						<Button onClick={() => setView("cancelBooking")}>
							{say("Cancel booking")}
						</Button>
						<Button variant="main" onClick={() => setView("moveDate")}>
							{say("Change date")}
						</Button>
					</>
				)}
				{(status === "Expired" || status === "Declined") && (
					<Link
						to={localePath(lang, "/stores")}
						onClick={onClose}
						className={buttonVariants({ variant: "main" })}
					>
						{say("See other lenders")}
					</Link>
				)}
				{booking.canReview && (
					<Button variant="main" onClick={() => setView("review")}>
						{say("Write a review")}
					</Button>
				)}
			</Actions>
			<ActionStatus error={act.error} note={act.note} />
		</Sheet>
	);
}

function CancelEnquiry({ booking, onClose }: ViewProps) {
	const { say } = useStore();
	const act = useAction();

	async function cancel() {
		const next = await act.run({ type: "cancelEnquiry", ref: booking.ref });
		return next ? onClose : undefined;
	}

	return (
		<Sheet
			title={say("Cancel this enquiry?")}
			text={say("{shop} is told, and {name} is free for others again.", {
				shop: booking.lenderName,
				name: bookingTitle(booking),
			})}
			onClose={onClose}
		>
			<Actions>
				<Button onClick={onClose}>{say("Keep enquiry")}</Button>
				<Button variant="main" onClick={cancel}>
					{say("Cancel enquiry")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

function MoveDate({ booking, onClose }: ViewProps) {
	const { state, say } = useStore();
	const act = useAction();
	const [date, setDate] = useState("");
	const [time, setTime] = useState(booking.time ?? "");
	const service = isService(booking.category);
	const wanted = { ...booking, time };
	const isBusy = !!date && !isFree(state, wanted, date, booking);

	async function ask() {
		const next = await act.run({
			type: "moveDate",
			ref: booking.ref,
			date,
			time: service ? time : undefined,
		});
		return next ? onClose : undefined;
	}

	return (
		<Sheet
			title={say("Pick a new date")}
			text={say("Your date is {date}. The lender replies in 24 hours.", {
				date: longDate(booking.date, say),
			})}
			onClose={onClose}
		>
			<Calendar
				say={say}
				now={state.now}
				selected={date}
				startAt={booking.date}
				isTaken={(day) =>
					day === booking.date || !isFree(state, wanted, day, booking)
				}
				onSelect={setDate}
			/>
			{service && (
				<TextField
					label={say("Time")}
					type="time"
					value={time}
					onChange={setTime}
				/>
			)}
			{isBusy && (
				<p
					role="status"
					className="flex items-center gap-2 font-bold text-bad-text text-sm"
				>
					<Icon name="alert" />
					{say(service ? "Busy at this time" : "Not available for this date")}
				</p>
			)}
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					disabled={!date || isBusy || (service && !time)}
					onClick={ask}
				>
					{say("Ask for this date")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

function WriteReview({ booking, onClose }: ViewProps) {
	const { say } = useStore();
	const act = useAction();
	const [stars, setStars] = useState(0);
	const [text, setText] = useState("");

	async function post() {
		const { ref } = booking;
		const next = await act.run({ type: "review", ref, stars, text });
		return next ? onClose : undefined;
	}

	return (
		<Sheet
			title={say("How was it?")}
			text={booking.lenderName}
			onClose={onClose}
		>
			<fieldset className="flex">
				<legend className="sr-only">{say("Stars")}</legend>
				{[1, 2, 3, 4, 5].map((count) => (
					<label
						key={count}
						className={`press relative grid size-12 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-gold ${count <= stars ? "text-gold [&_svg]:fill-current" : "text-muted"}`}
					>
						<Icon name="star" />
						<input
							type="radio"
							name="stars"
							aria-label={say("{count} stars", { count })}
							checked={count === stars}
							onChange={() => setStars(count)}
							className="absolute inset-0 cursor-pointer opacity-0"
						/>
					</label>
				))}
			</fieldset>
			<NoteField
				label={say("Your review")}
				value={text}
				limit={300}
				onChange={setText}
			/>
			<Actions>
				<Button onClick={onClose}>{say("Later")}</Button>
				<Button variant="main" disabled={stars === 0} onClick={post}>
					{say("Post review")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
