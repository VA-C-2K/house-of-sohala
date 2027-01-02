import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { BookingFacts, bookingTitle } from "~/components/common/booking-facts";
import { CancelBooking } from "~/components/common/cancel-booking";
import { ContactLinks } from "~/components/common/contact-links";
import { DateRangeSheet } from "~/components/common/date-range";
import { ActionStatus } from "~/components/ui/action-status";
import { Badge, toneFor } from "~/components/ui/badge";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { SelectField, TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAction } from "~/hooks/use-action";
import { getLang, localePath, rupees } from "~/lib/i18n";
import {
	addDays,
	clock,
	daysBetween,
	hourText,
	longDate,
	rangeText,
} from "~/store/dates";
import { firstTeamId, isRecorded, jobIsReady, jobText } from "~/store/register";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Lead, LeadChange } from "~/store/types";
import { ItemMoves, MarkAllReturned } from "./item-moves";
import { JobsFields, newJob } from "./jobs-fields";
import { AddPayment, MoneyNotes } from "./money-notes";
import { SourceTag } from "./source-tag";

type View =
	"details" | "accept" | "amount" | "cleaning" | "cancel" | "jobs" | "payment";
type LeadSheetProps = { lead: Lead; startView?: View; onClose: () => void };
type ViewProps = {
	lead: Lead;
	onClose: () => void;
	setView: (view: View) => void;
};

export function useLeadSheet() {
	const { state } = useStore();
	const [search, setSearch] = useSearchParams();
	const lead = state.lender?.leads.find(
		({ ref }) => ref === search.get("booking"),
	);
	const show = (params: Record<string, string>) =>
		setSearch(params, { preventScrollReset: true });
	return {
		open: (ref: string) => show({ booking: ref }),
		addPayment: (ref: string) => show({ booking: ref, add: "payment" }),
		sheet: lead && (
			<LeadSheet
				key={lead.ref}
				lead={lead}
				startView={search.get("add") === "payment" ? "payment" : "details"}
				onClose={() => show({})}
			/>
		),
	};
}

export function LeadSheet({
	lead,
	startView = "details",
	onClose,
}: LeadSheetProps) {
	const [view, setView] = useState(startView);
	const props = { lead, onClose, setView };
	if (view === "accept") return <AcceptJobs {...props} />;
	if (view === "amount") return <ConfirmAmount {...props} />;
	if (view === "cleaning") return <CleaningDay {...props} />;
	if (view === "jobs") return <EditJobs {...props} />;
	if (view === "payment") {
		return <AddPayment lead={lead} onClose={onClose} />;
	}
	if (view === "cancel" && lead.channel === "Shop") {
		return <CancelShopBooking {...props} />;
	}
	if (view === "cancel") {
		return (
			<CancelBooking bookingRef={lead.ref} by="lender" onClose={onClose} />
		);
	}
	return <Details {...props} />;
}

function useMessage(lead: Lead) {
	const { say } = useStore();
	const { status, replyBy = 0, newDate, date, customerSays } = lead;
	if (lead.answersDiffer) {
		return say("The two answers differ. An admin is checking.");
	}
	if (lead.adminSays) {
		return say(
			lead.adminSays === "yes"
				? "An admin checked this: booked."
				: "An admin checked this: not booked.",
		);
	}
	if (status === "New" || status === "Accepted") {
		if (customerSays === "yes") {
			return say("The customer says they booked. Did they book with you?");
		}
		if (customerSays === "no") {
			return say(
				"The customer says they did not book. Did they book with you?",
			);
		}
		return say("Did this customer book with you?");
	}
	if (status === "Waiting") {
		return say("Reply by {time}, or this enquiry closes.", {
			time: clock(replyBy, say),
		});
	}
	if (status === "Expired") return say("You did not reply in 24 hours.");
	if (status === "Declined") return say("You declined this enquiry.");
	if (status === "Date change requested") {
		return say("The customer asks for {date}.", {
			date: [
				longDate(newDate ?? date, say),
				lead.newTime && hourText(lead.newTime),
			]
				.filter(Boolean)
				.join(", "),
		});
	}
	if (status === "Cancellation under review") {
		return say("An admin is checking this cancellation.");
	}
	return "";
}

function Details({ lead, onClose, setView }: ViewProps) {
	const { state, say } = useStore();
	const act = useAction();
	const sending = act.status === "saving";
	const message = useMessage(lead);
	const { status, cleaning } = lead;
	const fromShop = lead.channel === "Shop";
	const fromApp = !fromShop;
	const service = isService(lead.category);
	const lang = getLang(useParams().lang) ?? "en";
	const settled = lead.answersDiffer || !!lead.adminSays;
	const open = (status === "New" || status === "Accepted") && !settled;
	const confirmed = status === "Confirmed" && !settled;
	const canContact =
		confirmed ||
		status === "Date change requested" ||
		(open && !state.lender?.hidden);

	function change(step: LeadChange, text: string) {
		return act.run(
			{ type: "lead", ref: lead.ref, change: step },
			{ note: say(text) },
		);
	}

	async function acceptDate() {
		const next = await change("acceptDate", "Date changed");
		const saved = next?.lender?.leads.find(({ ref }) => ref === lead.ref);
		if (saved?.cleaning && !saved.cleaning.asked) setView("cleaning");
	}

	async function changeAndClose(step: LeadChange) {
		const next = await act.run({ type: "lead", ref: lead.ref, change: step });
		return next ? onClose : undefined;
	}

	return (
		<Sheet title={lead.customer} onClose={onClose}>
			<div className="flex items-center gap-2">
				<span className="flex grow flex-wrap items-center gap-2">
					<Badge variant={toneFor(status)}>{say(status)}</Badge>
					<SourceTag lead={lead} />
				</span>
				{canContact && (
					<ContactLinks phone={lead.phone} bookingRef={lead.ref} />
				)}
			</div>
			{fromShop && lead.addedBy && (
				<p className="text-muted text-sm">
					{say("Added by {name}", { name: lead.addedBy })}
				</p>
			)}
			<BookingFacts
				forLender
				booking={{ ...lead, price: lead.amount ?? lead.price }}
			/>
			{lead.isActive && !service && (
				<div className="border-line border-t pt-2">
					<ItemMoves lead={lead} />
					<MarkAllReturned lead={lead} />
				</div>
			)}
			{lead.isActive && service && (
				<ul className="flex flex-col gap-2 border-line border-t pt-4 text-sm">
					{[...lead.jobs.entries()].map(([index, job]) => (
						<li key={index}>
							<b>{longDate(job.date, say)}</b>
							<p className="text-muted">
								{jobText(job, state.lender?.shop?.teams ?? [])}
							</p>
						</li>
					))}
				</ul>
			)}
			{isRecorded(lead) && (
				<MoneyNotes lead={lead} onAdd={() => setView("payment")} />
			)}
			{lead.cancelReason && (
				<p className="text-muted text-sm">
					{say("Reason")}: {say(lead.cancelReason)}
				</p>
			)}
			{open && lead.hold === "on" && status === "New" && lead.holdUntil && (
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-soft p-4">
					<span className="text-sm">
						{say("Hold ends {time}", { time: clock(lead.holdUntil, say) })}
					</span>
					<Button
						disabled={sending}
						onClick={() => change("release", "Piece released")}
					>
						{say("Release")}
					</Button>
				</div>
			)}
			{confirmed && cleaning && (
				<p className="text-sm">
					{say("Cleaning day")}:{" "}
					{cleaning.marked
						? longDate(cleaning.day, say)
						: say(cleaning.free ? "Not marked" : "Next day is already booked")}
				</p>
			)}
			{message && <p>{message}</p>}
			<Actions>
				{status === "Waiting" && (
					<>
						<Button
							disabled={sending}
							onClick={() => changeAndClose("decline")}
						>
							{say("Decline")}
						</Button>
						<Button
							variant="main"
							disabled={sending}
							onClick={() =>
								fromApp && service
									? setView("accept")
									: change("accept", "Enquiry accepted")
							}
						>
							{say("Accept")}
						</Button>
					</>
				)}
				{open && (
					<>
						<Button
							disabled={sending}
							onClick={() => changeAndClose("notBooked")}
						>
							{say("Not booked")}
						</Button>
						<Button variant="main" onClick={() => setView("amount")}>
							{say("Booked")}
						</Button>
					</>
				)}
				{status === "Date change requested" && (
					<>
						<Button
							disabled={sending}
							onClick={() => change("declineDate", "Date stays the same")}
						>
							{say("Decline")}
						</Button>
						<Button variant="main" disabled={sending} onClick={acceptDate}>
							{say("Accept")}
						</Button>
					</>
				)}
				{confirmed && (
					<Button onClick={() => setView("cancel")}>
						{say("Cancel booking")}
					</Button>
				)}
				{confirmed && fromShop && (
					<Link
						to={localePath(lang, `/lender/bookings/${lead.ref}`)}
						className={buttonVariants()}
					>
						<Icon name="edit" />
						{say("Edit")}
					</Link>
				)}
				{confirmed && !fromShop && service && (
					<Button onClick={() => setView("jobs")}>
						<Icon name="edit" />
						{say("Time and place")}
					</Button>
				)}
				{confirmed && cleaning?.marked && (
					<Button
						disabled={sending}
						onClick={() => change("skipCleaningDay", "The day is free")}
					>
						{say("Free the day")}
					</Button>
				)}
				{confirmed && cleaning?.free && !cleaning.marked && (
					<Button variant="main" onClick={() => setView("cleaning")}>
						{say("Mark cleaning day")}
					</Button>
				)}
			</Actions>
			<ActionStatus error={act.error} note={act.note} />
		</Sheet>
	);
}

function ConfirmAmount({ lead, onClose, setView }: ViewProps) {
	const { say } = useStore();
	const act = useAction();
	const [items, setItems] = useState(lead.items);
	const [amount, setAmount] = useState(String(lead.price || ""));
	const value = Number(amount.replace(/\D/g, ""));
	const service = isService(lead.category);
	const [dates, setDates] = useState({ out: lead.out, back: lead.back });
	const { state } = useStore();
	const [jobs, setJobs] = useState(
		lead.jobs.length > 0 || !service
			? lead.jobs
			: [newJob(lead.date, firstTeamId(state.lender?.shop?.teams), lead.time)],
	);
	const [choosing, setChoosing] = useState(false);
	const choiceOf = (listingId?: number) =>
		lead.choices.find((choice) => choice.listingId === listingId);
	const ready =
		value > 0 &&
		(service ? jobs.every(jobIsReady) : items.length > 0) &&
		items.every(({ listingId, size = "" }) => {
			const choice = choiceOf(listingId);
			if (!choice) return true;
			return choice.hasSizes ? choice.freeSizes.includes(size) : choice.isFree;
		});

	async function confirm() {
		const next = await act.run({
			type: "booked",
			ref: lead.ref,
			items,
			amount: value,
			...dates,
			jobs,
		});
		if (!next) return;
		const saved = next.lender?.leads.find(({ ref }) => ref === lead.ref);
		const asksCleaning = saved?.cleaning && !saved.cleaning.asked;
		return asksCleaning ? () => setView("cleaning") : onClose;
	}

	return (
		<Sheet
			title={say("Confirm the final amount")}
			text={`${lead.customer}, ${lead.ref}`}
			onClose={onClose}
		>
			{!service && lead.items.length === 0 && (
				<SelectField
					label={say("Item")}
					value={String(items[0]?.listingId ?? "")}
					options={[
						{ value: "", text: say("Choose an item"), disabled: true },
						...lead.choices.map(({ listingId, name, isFree }) => ({
							value: String(listingId),
							text: isFree ? name : `${name}, ${say("none left")}`,
							disabled: !isFree,
						})),
					]}
					onChange={(id) => {
						const choice = choiceOf(Number(id));
						if (!choice) return;
						setItems([{ name: choice.name, listingId: choice.listingId }]);
						setAmount(String(choice.price));
					}}
				/>
			)}
			{items.map((item) => {
				const choice = choiceOf(item.listingId);
				if (!choice?.hasSizes) return null;
				const { size = "" } = item;
				return (
					<SelectField
						key={item.name}
						label={say("Size for {name}", { name: item.name })}
						value={choice.freeSizes.includes(size) ? size : ""}
						options={[
							{ value: "", text: say("Choose a size"), disabled: true },
							...choice.freeSizes.map((name) => ({ value: name, text: name })),
						]}
						onChange={(chosen) =>
							setItems(
								items.map((old) =>
									old === item ? { ...old, size: chosen } : old,
								),
							)
						}
					/>
				);
			})}
			<TextField
				label={say("Amount (₹)")}
				inputMode="numeric"
				value={amount}
				onChange={setAmount}
				hint={
					lead.price > 0 && value !== lead.price
						? say("You listed {price}.", { price: rupees(lead.price) })
						: undefined
				}
			/>
			{service ? (
				<JobsFields jobs={jobs} bookingRef={lead.ref} onChange={setJobs} />
			) : (
				<div className="flex flex-wrap items-center justify-between gap-2">
					<span className="text-sm">{say("Goes out and comes back")}</span>
					<Button onClick={() => setChoosing(true)}>
						<Icon name="cal" />
						{rangeText(dates.out, daysBetween(dates.out, dates.back) + 1, say)}
					</Button>
				</div>
			)}
			{choosing && (
				<DateRangeSheet
					title={say("Goes out and comes back")}
					text={say("The dates must cover the event days.")}
					from={dates.out}
					to={dates.back}
					noLimit
					isTaken={() => false}
					onSave={(out, days) => {
						setDates({ out, back: addDays(out, days - 1) });
						setChoosing(false);
					}}
					onClose={() => setChoosing(false)}
				/>
			)}
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button variant="main" disabled={!ready} onClick={confirm}>
					{say("Confirm")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

function CleaningDay({ lead, onClose }: ViewProps) {
	const { say } = useStore();
	const act = useAction();
	const sending = act.status === "saving";
	if (!lead.cleaning) return null;
	const date = longDate(lead.cleaning.day, say);

	async function answer(change: LeadChange) {
		const next = await act.run(
			{ type: "lead", ref: lead.ref, change },
			{ toast: true, note: say("Cleaning day saved") },
		);
		return next ? onClose : undefined;
	}

	return (
		<Sheet
			title={say("Keep a day for cleaning?")}
			text={say(
				"{name} comes back before {date}. If you mark it, one piece is not available that day.",
				{ name: bookingTitle(lead), date },
			)}
			onClose={onClose}
		>
			<Actions>
				<Button disabled={sending} onClick={() => answer("skipCleaningDay")}>
					{say("Not needed")}
				</Button>
				<Button
					variant="main"
					disabled={sending}
					onClick={() => answer("keepCleaningDay")}
				>
					{say("Mark not available")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

function AcceptJobs({ lead, onClose }: ViewProps) {
	const { state, say } = useStore();
	const act = useAction();
	const [jobs, setJobs] = useState([
		newJob(lead.date, firstTeamId(state.lender?.shop?.teams), lead.time),
	]);
	return (
		<Sheet title={say("Time and place")} text={lead.customer} onClose={onClose}>
			<JobsFields jobs={jobs} bookingRef={lead.ref} onChange={setJobs} />
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					disabled={!jobs.every(jobIsReady)}
					onClick={async () => {
						const action = {
							type: "lead",
							ref: lead.ref,
							change: "accept",
							jobs,
						} as const;
						return (await act.run(action, {
							note: say("Enquiry accepted"),
						}))
							? onClose
							: undefined;
					}}
				>
					{say("Accept")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

function EditJobs({ lead, onClose }: ViewProps) {
	const { say } = useStore();
	const act = useAction();
	const [jobs, setJobs] = useState(lead.jobs);
	return (
		<Sheet title={say("Time and place")} text={lead.customer} onClose={onClose}>
			<JobsFields jobs={jobs} bookingRef={lead.ref} onChange={setJobs} />
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					disabled={!jobs.every(jobIsReady)}
					onClick={async () => {
						const action = { type: "saveJobs", ref: lead.ref, jobs } as const;
						return (await act.run(action)) ? onClose : undefined;
					}}
				>
					{say("Save")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

function CancelShopBooking({ lead, onClose }: ViewProps) {
	const { say } = useStore();
	const act = useAction();
	return (
		<Sheet
			title={say("Cancel this booking?")}
			text={say("The items and dates are free again.")}
			onClose={onClose}
		>
			<Actions>
				<Button onClick={onClose}>{say("Keep booking")}</Button>
				<Button
					variant="main"
					onClick={async () => {
						const next = await act.run({
							type: "cancelShopBooking",
							ref: lead.ref,
						});
						return next ? onClose : undefined;
					}}
				>
					{say("Cancel booking")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
