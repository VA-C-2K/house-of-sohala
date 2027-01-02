import type { Job, PaymentKind, Team } from "@sohala/shared";
import { addDays, hourText } from "./dates";
import type { BookingItem, Lead, LenderListing } from "./types";

export type Move = "out" | "back";

export function isOverdue(lead: Lead, item: BookingItem, today: string) {
	return !!item.outOn && !item.backOn && lead.back < today;
}

export function isRecorded({ isActive, status }: Lead) {
	return isActive || status === "Completed";
}

export function movesOn(lead: Lead, day: string, today: string) {
	const goesOut = lead.items.some(({ outOn = lead.out }) => outOn === day);
	const comesBack = lead.items.some(({ backOn = lead.back }) => backOn === day);
	const isOut = lead.items.some((item) => {
		const { outOn = lead.out, backOn = lead.back } = item;
		const last = isOverdue(lead, item, today) ? addDays(today, 1) : backOn;
		return outOn < day && day < last;
	});
	return { goesOut, comesBack, isOut: isOut && !comesBack };
}

export function jobsOn(leads: Lead[], day: string) {
	return leads
		.filter(isRecorded)
		.flatMap((lead) => lead.jobs.map((job) => ({ lead, job })))
		.filter(({ job }) => job.date === day)
		.sort((one, other) => one.job.start.localeCompare(other.job.start));
}

export function timeText({ start, end }: Job) {
	return [start, end].filter(Boolean).map(hourText).join(" – ");
}

export function jobText(job: Job, teams: Team[]) {
	const team = teams.find(({ id }) => id === job.teamId);
	return [timeText(job), job.place, teams.length > 1 && team?.name]
		.filter(Boolean)
		.join(", ");
}

export function jobIsReady({ date, start, end }: Job) {
	return !!date && !!start && !!end && start !== end;
}

export function firstTeamId(teams: Team[] = []) {
	return teams.find(({ active }) => active)?.id ?? 1;
}

export function moneyOf({ amount, price, payments }: Lead) {
	const sum = (kind: PaymentKind) =>
		payments
			.filter((payment) => payment.kind === kind)
			.reduce((total, payment) => total + payment.amount, 0);
	const total = amount ?? price;
	const received = sum("advance") + sum("rent");
	return {
		total,
		received,
		balance: total - received,
		depositHeld: sum("deposit") - sum("deposit_returned"),
	};
}

export function isToCollect(lead: Lead, today: string) {
	const starts = lead.jobs.length > 0 ? lead.jobs[0].date : lead.out;
	return isRecorded(lead) && starts <= today && moneyOf(lead).balance > 0;
}

function hoursOf({ start, end }: Job) {
	const [from, to] = [start, end].map(
		(time) => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60,
	);
	return { from, to: to > from ? to : to + 24 };
}

export function timesClash(one: Job, other: Job) {
	if (one.date !== other.date || one.teamId !== other.teamId) return false;
	if (![one.start, one.end, other.start, other.end].every(Boolean))
		return false;
	const first = hoursOf(one);
	const second = hoursOf(other);
	return first.from < second.to && second.from < first.to;
}

export function freePieces(
	listing: LenderListing,
	size: string,
	{ out, back }: { out: string; back: string },
	old?: Lead,
) {
	const stock = listing.stock[size];
	if (!stock) return 0;
	const own = old?.items.filter(
		(item) => item.listingId === listing.id && (item.size ?? "") === size,
	);
	let free = stock.pieces;
	for (let day = out; day <= back; day = addDays(day, 1)) {
		const used = stock.booked.filter((item) => item === day).length;
		const isOwn = old && day >= old.out && day <= old.back;
		free = Math.min(
			free,
			stock.pieces - used + (isOwn ? (own?.length ?? 0) : 0),
		);
	}
	return Math.max(0, free);
}
