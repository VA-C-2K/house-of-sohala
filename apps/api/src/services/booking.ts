import {
	type Db,
	type Lead,
	type Lender,
	Op,
	type Transaction,
} from "@sohala/db";
import {
	type bookingSchema,
	type Job,
	type leadActionSchema,
	maxBookingDays,
} from "@sohala/shared";
import type { z } from "zod";
import { addDays, indiaDay, slotStatuses } from "./availability";
import { isFree } from "./hold";
import {
	isPiece,
	lockLead,
	lockLender,
	lockSizes,
	pickSize,
	releaseHolds,
} from "./lead";

type Action = z.output<typeof leadActionSchema>;
type Booking = z.output<typeof bookingSchema>;

export const noPiece = "no_piece";

function hasUnknownTeam(lender: Lender, jobs: Job[]) {
	const active = lender.teams.filter(({ active }) => active);
	const ids = active.length > 0 ? active.map(({ id }) => id) : [1];
	return jobs.some(({ teamId }) => !ids.includes(teamId));
}

export async function saveJobs(
	{ BlockedDay, BookingSlot, Lead }: Db,
	lender: Lender,
	leadId: number,
	jobs: Job[],
	transaction: Transaction,
) {
	const warnings: string[] = [];
	const slots = jobs.map(({ date, start, end, place, teamId }) => ({
		leadId,
		teamId,
		place,
		startsAt: new Date(`${date}T${start}:00+05:30`),
		endsAt: new Date(
			`${end > start ? date : addDays(date, 1)}T${end}:00+05:30`,
		),
	}));
	for (const [index, { teamId, startsAt, endsAt }] of slots.entries()) {
		const { date } = jobs[index] as Job;
		const closed = await BlockedDay.count({
			where: { lenderId: lender.id, listingSizeId: null, day: date },
			transaction,
		});
		if (closed > 0) warnings.push(`You marked ${date} as closed`);
		const clashes = await BookingSlot.count({
			where: {
				teamId,
				startsAt: { [Op.lt]: endsAt },
				endsAt: { [Op.gt]: startsAt },
			},
			include: {
				model: Lead,
				as: "lead",
				where: {
					id: { [Op.ne]: leadId },
					lenderId: lender.id,
					status: slotStatuses,
				},
				required: true,
			},
			transaction,
		});
		if (clashes > 0) {
			const team = lender.teams.find(({ id }) => id === teamId);
			const name = team?.name ?? "This team";
			warnings.push(`${name} already has a job then on ${date}`);
		}
	}
	await BookingSlot.destroy({ where: { leadId }, transaction });
	await BookingSlot.bulkCreate(slots, { transaction });
	return warnings;
}

export async function pickItems(
	{ Listing, ListingSize }: Db,
	lenderId: number,
	items: Booking["items"],
	transaction: Transaction,
) {
	const listings = await Listing.findAll({
		where: { lenderId, id: items.map(({ listingId }) => listingId) },
		include: { model: ListingSize, as: "sizes" },
		transaction,
	});
	const chosen: {
		listingId: number;
		listingSizeId: number | null;
		price: number | null;
	}[] = [];
	for (const item of items) {
		const listing = listings.find(({ id }) => id === item.listingId);
		if (!listing) return "item_not_found";
		const size = pickSize(listing, item.size);
		if (size === undefined || (size === null && isPiece(listing))) {
			return "choose_size";
		}
		chosen.push({
			listingId: listing.id,
			listingSizeId: size?.id ?? null,
			price: listing.price,
		});
	}
	return chosen;
}

export async function checkRoom(
	db: Db,
	rows: { listingSizeId: number | null }[],
	{ outOn, backOn }: { outOn: string; backOn: string },
	skip: Parameters<typeof isFree>[3]["skip"],
	transaction: Transaction,
) {
	if (backOn < outOn) return "back_before_out";
	if (backOn >= addDays(outOn, maxBookingDays)) {
		return "booking_too_long";
	}
	const sizes = await lockSizes(
		db,
		rows.flatMap(({ listingSizeId }) => listingSizeId ?? []),
		transaction,
	);
	for (const size of sizes) {
		const wanted = rows.filter(
			({ listingSizeId }) => listingSizeId === size.id,
		).length;
		const free = await isFree(db, size, outOn, {
			to: backOn,
			wanted,
			skip,
			transaction,
		});
		if (!free) return noPiece;
	}
	return null;
}

const skipOwn = ({ customerId, eventDate, id }: Lead) => ({
	customerId,
	eventDate,
	leadId: id,
});

export function actOnLead(
	db: Db,
	lenderId: number,
	leadId: number,
	{ action, jobs }: Action,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id: leadId, lenderId }, transaction);
		if (!lead) return null;
		const items = await db.LeadItem.findAll({
			where: { leadId },
			transaction,
		});
		const isWaiting =
			lead.status === "waiting" &&
			lead.replyBy !== null &&
			lead.replyBy > new Date();
		let warnings: string[] = [];

		if (action === "accept") {
			if (!isWaiting) return "cannot_accept";
			if (lead.eventDate < indiaDay()) return "date_passed";
			const lender = await lockLender(db, lenderId, transaction);
			if (lender.kind === "shop") {
				const sizes = await lockSizes(
					db,
					items.flatMap(({ listingSizeId }) => listingSizeId ?? []),
					transaction,
				);
				for (const size of sizes) {
					const free = await isFree(db, size, lead.eventDate, {
						to: addDays(lead.eventDate, lead.days - 1),
						skip: skipOwn(lead),
						transaction,
					});
					if (!free) return noPiece;
				}
			} else {
				if (jobs.length === 0) return "job_required";
				if (hasUnknownTeam(lender, jobs)) return "choose_team";
				warnings = await saveJobs(db, lender, leadId, jobs, transaction);
			}
			await db.LeadItem.update(
				{ holdState: "kept", holdUntil: null },
				{
					where: { leadId, listingSizeId: { [Op.ne]: null } },
					transaction,
				},
			);
			await lead.update({ status: "accepted" }, { transaction });
		} else if (action === "decline") {
			if (!isWaiting) return "cannot_decline";
			await releaseHolds(db, leadId, transaction);
			await lead.update({ status: "declined" }, { transaction });
		} else if (action === "not_booked") {
			if (lead.status !== "new" && lead.status !== "accepted") {
				return "cannot_mark_not_booked";
			}
			await releaseHolds(db, leadId, transaction);
			await lead.update(
				{ status: "not_booked", lenderSays: false },
				{ transaction },
			);
		} else {
			if (lead.status !== "new" && lead.status !== "waiting") {
				return "nothing_held";
			}
			const [released] = await releaseHolds(db, leadId, transaction);
			if (released === 0) return "nothing_held";
		}
		return { warnings };
	});
}

export function bookLead(
	db: Db,
	lenderId: number,
	leadId: number,
	{ amount, items, outOn, backOn, jobs }: Booking,
) {
	const { sequelize, BookingSlot, Lead, LeadItem, Listing } = db;
	return sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id: leadId, lenderId }, transaction);
		if (!lead) return null;
		if (lead.status !== "new" && lead.status !== "accepted") {
			return "cannot_mark_booked";
		}
		const lender = await lockLender(db, lenderId, transaction);
		const isShop = lender.kind === "shop";

		const current = await LeadItem.findAll({
			where: { leadId },
			include: { model: Listing, as: "listing" },
			transaction,
		});
		const picked = await pickItems(db, lenderId, items, transaction);
		if (typeof picked === "string") return picked;
		const rows = items.length > 0 ? picked : current;
		if (isShop) {
			if (rows.length === 0) return "choose_item";
			const isUnsized = current.some(
				({ listingSizeId, listing }) =>
					listingSizeId === null && listing && isPiece(listing),
			);
			if (items.length === 0 && isUnsized) return "choose_size";
		}

		let warnings: string[] = [];
		let dates: { outOn: string; backOn: string } | undefined;
		if (isShop) {
			dates = {
				outOn: outOn ?? lead.eventDate,
				backOn: backOn ?? addDays(lead.eventDate, lead.days - 1),
			};
			const skip = skipOwn(lead);
			const problem = await checkRoom(db, rows, dates, skip, transaction);
			if (problem) return problem;
		} else if (jobs.length > 0) {
			if (hasUnknownTeam(lender, jobs)) return "choose_team";
			warnings = await saveJobs(db, lender, leadId, jobs, transaction);
		} else if (
			(await BookingSlot.count({ where: { leadId }, transaction })) === 0
		) {
			return "job_required";
		}

		if (items.length > 0) {
			await LeadItem.destroy({ where: { leadId }, transaction });
			await LeadItem.bulkCreate(
				rows.map(({ listingId, listingSizeId, price }) => ({
					leadId,
					listingId,
					listingSizeId,
					price,
					holdState: "booked" as const,
				})),
				{ transaction },
			);
		} else {
			await LeadItem.update(
				{ holdState: "booked", holdUntil: null },
				{ where: { leadId }, transaction },
			);
		}
		const total = rows.reduce((sum, { price }) => sum + (price ?? 0), 0);
		await lead.update(
			{
				...dates,
				status: "booked",
				lenderSays: true,
				bookedAt: new Date(),
				amount,
				listedTotal: total ? total * lead.days : null,
			},
			{ transaction },
		);

		const siblings = await LeadItem.findAll({
			where: {
				holdState: "held",
				listingId: rows.map(({ listingId }) => listingId),
			},
			include: {
				model: Lead,
				as: "lead",
				where: {
					id: { [Op.ne]: leadId },
					customerId: lead.customerId,
					eventDate: lead.eventDate,
				},
				required: true,
			},
			transaction,
		});
		await LeadItem.update(
			{ holdState: "released", holdUntil: null },
			{ where: { id: siblings.map(({ id }) => id) }, transaction },
		);
		return { warnings };
	});
}

export function editJobs(
	db: Db,
	lenderId: number,
	leadId: number,
	jobs: Job[],
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id: leadId, lenderId }, transaction);
		if (!lead) return null;
		if (lead.status !== "accepted" && lead.status !== "booked") {
			return "jobs_locked";
		}
		const lender = await lockLender(db, lenderId, transaction);
		if (lender.kind === "shop") return "artists_only";
		if (hasUnknownTeam(lender, jobs)) return "choose_team";
		return {
			warnings: await saveJobs(db, lender, leadId, jobs, transaction),
		};
	});
}
