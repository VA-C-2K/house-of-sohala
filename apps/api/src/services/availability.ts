import { type Db, type Lender, Op, type Transaction } from "@sohala/db";
import { activeBookingStatuses } from "@sohala/shared";

export const slotStatuses = ["accepted" as const, ...activeBookingStatuses];

export function indiaDay(time = new Date()) {
	return new Date(time.getTime() + 5.5 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 10);
}

export function addDays(day: string, count: number) {
	return new Date(Date.parse(day) + count * 24 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 10);
}

export async function takenDays(
	{ Lead, LeadItem, BlockedDay }: Db,
	sizeIds: number[],
	from: string,
	{
		to,
		transaction,
		skip,
	}: {
		to?: string;
		transaction?: Transaction;
		skip?: { customerId: string | null; eventDate: string; leadId?: number };
	} = {},
) {
	const items = await LeadItem.findAll({
		where: {
			listingSizeId: sizeIds,
			[Op.or]: [
				{ holdState: "held", holdUntil: { [Op.gt]: new Date() } },
				{ "$lead.status$": slotStatuses },
			],
		},
		include: { model: Lead, as: "lead", required: true },
		transaction,
		raw: true,
		nest: true,
	});
	const blocked = await BlockedDay.findAll({
		where: {
			listingSizeId: sizeIds,
			day: { [Op.gte]: from, ...(to && { [Op.lte]: to }) },
			...(skip?.leadId && {
				leadId: { [Op.or]: [{ [Op.ne]: skip.leadId }, { [Op.is]: null }] },
			}),
		},
		transaction,
		raw: true,
	});

	const taken = new Map<number, Map<string, number>>();
	const take = (sizeId: number, day: string, pieces: number) => {
		const days = taken.get(sizeId) ?? new Map<string, number>();
		taken.set(sizeId, days.set(day, (days.get(day) ?? 0) + pieces));
	};
	const today = indiaDay();
	const booked = new Set<string>();
	const held = new Set<string>();

	const isBooking = ({ lead }: (typeof items)[number]) =>
		(activeBookingStatuses as readonly string[]).includes(lead?.status ?? "");
	for (const item of items.sort((a, b) => +isBooking(b) - +isBooking(a))) {
		const { lead, listingSizeId: sizeId, cameBackAt } = item;
		if (!lead || sizeId === null || item.leadId === skip?.leadId) continue;
		const active = isBooking(item);
		if (!active && !["new", "waiting", "accepted"].includes(lead.status)) {
			continue;
		}
		const isSkipped =
			skip &&
			lead.customerId === skip.customerId &&
			lead.eventDate === skip.eventDate;
		if (!active && isSkipped) continue;
		const customer = `${sizeId}/${lead.customerId ?? lead.id}/${lead.eventDate}`;
		const eventEnd = addDays(lead.eventDate, lead.days - 1);
		let start = lead.eventDate;
		let end = eventEnd;
		if (active) {
			booked.add(customer);
			start = lead.outOn ?? start;
			end = lead.backOn ?? end;
			const wentOut = item.wentOutAt && indiaDay(item.wentOutAt);
			if (wentOut && wentOut < start) start = wentOut;
			if (cameBackAt) end = indiaDay(cameBackAt);
			else if (wentOut && end < today) end = today;
		} else if (booked.has(customer)) continue;

		for (let day = start; day <= end; day = addDays(day, 1)) {
			if (day < from || (to && day > to)) continue;
			if (!active) {
				const key = `${customer}/${day}`;
				if (held.has(key)) continue;
				held.add(key);
			}
			take(sizeId, day, 1);
		}
	}
	for (const { listingSizeId, day, pieces } of blocked) {
		if (listingSizeId !== null) take(listingSizeId, day, pieces);
	}
	return taken;
}

export async function piecesLeft(
	db: Db,
	listingIds: number[],
	date: string,
	days: number,
) {
	const sizes = await db.ListingSize.findAll({
		where: { listingId: listingIds },
		order: [["id", "ASC"]],
		raw: true,
	});
	const taken = await takenDays(
		db,
		sizes.map(({ id }) => id),
		date,
		{ to: addDays(date, days - 1) },
	);
	return listingIds.map((listingId) => ({
		listingId,
		sizes: sizes
			.filter((row) => row.listingId === listingId)
			.map(({ id, size, pieces, isAvailable }) => {
				const most = Math.max(0, ...(taken.get(id)?.values() ?? []));
				const left = isAvailable ? Math.max(0, pieces - most) : 0;
				return { size, left, pieces };
			}),
	}));
}

export async function isArtistBusy(
	{ BlockedDay, BookingSlot, Lead }: Db,
	lender: Lender,
	date: string,
	time: string,
	{ leadId, transaction }: { leadId?: number; transaction?: Transaction } = {},
) {
	const closed = await BlockedDay.count({
		where: { lenderId: lender.id, listingSizeId: null, day: date },
		transaction,
	});
	if (closed > 0) return true;

	const at = new Date(`${date}T${time}:00+05:30`);
	const jobs = await BookingSlot.findAll({
		attributes: ["teamId"],
		where: { startsAt: { [Op.lte]: at }, endsAt: { [Op.gt]: at } },
		include: {
			model: Lead,
			as: "lead",
			attributes: [],
			where: {
				lenderId: lender.id,
				status: slotStatuses,
				...(leadId && { id: { [Op.ne]: leadId } }),
			},
			required: true,
		},
		transaction,
		raw: true,
	});
	const teams = lender.teams.filter(({ active }) => active).map(({ id }) => id);
	const busy = new Set(
		jobs
			.map(({ teamId }) => teamId)
			.filter((id) => teams.length === 0 || teams.includes(id)),
	);
	return busy.size >= Math.max(1, teams.length);
}
