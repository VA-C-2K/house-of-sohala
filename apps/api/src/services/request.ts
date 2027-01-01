import { type Db, type Lead, Op, type Transaction } from "@sohala/db";
import {
	type cancelDecisionSchema,
	type cancelSchema,
	dateChangeReplyHours,
	leadChannels,
} from "@sohala/shared";
import type { z } from "zod";
import { addDays, indiaDay, isArtistBusy } from "./availability";
import { noPiece, saveJobs } from "./booking";
import { isFree } from "./hold";
import { indiaTime, lockLead, lockLender, lockSizes } from "./lead";

type Side = { lenderId: number } | { customerId: string };

const day = 24 * 60 * 60 * 1000;

const gone = "already_out";

const hasGoneOut = async (
	{ LeadItem }: Db,
	leadId: number,
	transaction: Transaction,
) =>
	(await LeadItem.count({
		where: { leadId, wentOutAt: { [Op.ne]: null } },
		transaction,
	})) > 0;

const eventEnd = ({ eventDate, days }: Lead) => addDays(eventDate, days - 1);

function shiftDates(lead: Lead, date: string) {
	const by = (Date.parse(date) - Date.parse(lead.eventDate)) / day;
	return {
		by,
		outOn: addDays(lead.outOn ?? lead.eventDate, by),
		backOn: addDays(lead.backOn ?? eventEnd(lead), by),
	};
}

async function hasRoom(
	db: Db,
	lead: Lead,
	date: string,
	transaction: Transaction,
) {
	const items = await db.LeadItem.findAll({
		where: { leadId: lead.id },
		transaction,
	});
	const sizes = await lockSizes(
		db,
		items.flatMap(({ listingSizeId }) => listingSizeId ?? []),
		transaction,
	);
	const { outOn, backOn } = shiftDates(lead, date);
	const skip = {
		customerId: lead.customerId,
		eventDate: date,
		leadId: lead.id,
	};
	for (const size of sizes) {
		const options = { to: backOn, skip, transaction };
		if (!(await isFree(db, size, outOn, options))) return false;
	}
	return true;
}

export function askDateChange(
	db: Db,
	customerId: string,
	id: number,
	date: string,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id, customerId }, transaction);
		if (!lead) return null;
		if (lead.status !== "booked") {
			return "date_change_unconfirmed";
		}
		if (lead.eventDate < indiaDay()) return "date_passed";
		if (date === lead.eventDate) return "same_date";
		if (await hasGoneOut(db, id, transaction)) return gone;

		const lender = await lockLender(db, lead.lenderId, transaction);
		if (lender.kind === "shop") {
			if (!(await hasRoom(db, lead, date, transaction))) return noPiece;
		} else {
			const time = lead.eventTime?.slice(0, 5) ?? "00:00";
			const options = { leadId: id, transaction };
			if (await isArtistBusy(db, lender, date, time, options)) {
				return "artist_busy";
			}
		}
		await db.BookingRequest.create(
			{
				leadId: id,
				type: "date_change",
				askedBy: customerId,
				newDate: date,
				replyBy: new Date(Date.now() + dateChangeReplyHours * 60 * 60 * 1000),
			},
			{ transaction },
		);
		await lead.update({ status: "date_change_requested" }, { transaction });
		return { warnings: [] };
	});
}

export function answerDateChange(
	db: Db,
	lenderId: number,
	id: number,
	accept: boolean,
) {
	const { sequelize, BlockedDay, BookingRequest, BookingSlot } = db;
	return sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id, lenderId }, transaction);
		if (!lead) return null;
		if (lead.status !== "date_change_requested") {
			return "no_date_change";
		}
		const request = await BookingRequest.findOne({
			where: { leadId: id, status: "pending", type: "date_change" },
			transaction,
			rejectOnEmpty: true,
		});
		let warnings: string[] = [];

		if (accept) {
			const date = request.newDate as string;
			if (date < indiaDay()) return "new_date_passed";
			const lender = await lockLender(db, lenderId, transaction);
			const { by, ...dates } = shiftDates(lead, date);
			const isShop = lender.kind === "shop";
			if (isShop) {
				if (!(await hasRoom(db, lead, date, transaction))) return noPiece;
			} else {
				const slots = await BookingSlot.findAll({
					where: { leadId: id },
					transaction,
				});
				const jobs = slots.map(({ startsAt, endsAt, place, teamId }) => ({
					date: addDays(indiaDay(startsAt), by),
					start: indiaTime(startsAt),
					end: indiaTime(endsAt),
					place,
					teamId,
				}));
				warnings = await saveJobs(db, lender, id, jobs, transaction);
			}
			await BlockedDay.destroy({ where: { leadId: id }, transaction });
			await lead.update(
				{
					...(isShop && dates),
					eventDate: date,
					status: "booked",
					cleaningMarked: null,
				},
				{ transaction },
			);
		} else {
			await lead.update({ status: "booked" }, { transaction });
		}
		await request.update(
			{ status: accept ? "approved" : "declined", decidedAt: new Date() },
			{ transaction },
		);
		return { warnings };
	});
}

export function askCancel(
	db: Db,
	userId: string,
	id: number,
	side: Side,
	{ reason, note }: z.output<typeof cancelSchema>,
	saveProof: () => Promise<string | null>,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id, ...side }, transaction);
		if (!lead) return null;
		if (lead.status !== "booked" && lead.status !== "date_change_requested") {
			return "cancel_unconfirmed";
		}
		if (eventEnd(lead) < indiaDay()) return "date_passed";
		if (await hasGoneOut(db, id, transaction)) return gone;

		await db.BookingRequest.update(
			{ status: "declined", decidedAt: new Date() },
			{ where: { leadId: id, status: "pending" }, transaction },
		);
		await db.BookingRequest.create(
			{
				leadId: id,
				type: "cancel",
				askedBy: userId,
				reason,
				note: note || null,
				proofKey: await saveProof(),
			},
			{ transaction },
		);
		await lead.update({ status: "cancel_review" }, { transaction });
		return { warnings: [] };
	});
}

export function confirmCancel(
	db: Db,
	customerId: string,
	id: number,
	confirms: boolean,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id, customerId }, transaction);
		if (!lead) return null;
		const request = await db.BookingRequest.findOne({
			where: {
				leadId: id,
				type: "cancel",
				status: ["pending", "approved"],
				askedBy: { [Op.ne]: customerId },
				customerConfirms: null,
			},
			transaction,
		});
		if (!request) return "nothing_to_confirm";
		await request.update({ customerConfirms: confirms }, { transaction });
		return { warnings: [] };
	});
}

export function decideCancel(
	db: Db,
	adminId: string,
	requestId: number,
	{ approve, note }: z.output<typeof cancelDecisionSchema>,
) {
	const { sequelize, BlockedDay, BookingRequest, Lead } = db;
	const where = { id: requestId, type: "cancel", status: "pending" } as const;
	return sequelize.transaction(async (transaction) => {
		const found = await BookingRequest.findOne({ where, transaction });
		if (!found) return null;
		const lead = await Lead.findByPk(found.leadId, {
			lock: true,
			transaction,
			rejectOnEmpty: true,
		});
		const [decided] = await BookingRequest.update(
			{
				status: approve ? "approved" : "declined",
				adminId,
				adminNote: note || null,
				decidedAt: new Date(),
			},
			{ where, transaction },
		);
		if (!decided) return null;
		if (approve) {
			await BlockedDay.destroy({ where: { leadId: lead.id }, transaction });
		}
		await lead.update(
			{ status: approve ? "cancelled" : "booked" },
			{ transaction },
		);
		return { leadId: lead.id };
	});
}

export function markCleaning(
	db: Db,
	lenderId: number,
	id: number,
	mark: boolean,
) {
	const { sequelize, BlockedDay, LeadItem } = db;
	return sequelize.transaction(async (transaction) => {
		const where = { id, lenderId, channel: [...leadChannels] };
		const lead = await lockLead(db, where, transaction);
		if (!lead) return null;
		const { backOn } = lead;
		if (lead.status !== "booked" || !backOn) {
			return "cleaning_unconfirmed";
		}
		const items = await LeadItem.findAll({
			where: { leadId: id, listingSizeId: { [Op.ne]: null } },
			transaction,
		});
		const sizes = await lockSizes(
			db,
			items.flatMap(({ listingSizeId }) => listingSizeId ?? []),
			transaction,
		);
		await BlockedDay.destroy({ where: { leadId: id }, transaction });
		const warnings: string[] = [];
		if (mark) {
			for (const size of sizes) {
				const back = items.find(
					({ listingSizeId }) => listingSizeId === size.id,
				)?.cameBackAt;
				const next = addDays(back ? indiaDay(back) : backOn, 1);
				const skip = {
					customerId: lead.customerId,
					eventDate: next,
					leadId: id,
				};
				const options = { to: next, skip, transaction };
				if (!(await isFree(db, size, next, options))) {
					warnings.push(`Another booking needs this piece on ${next}`);
				}
				await BlockedDay.create(
					{
						lenderId,
						listingSizeId: size.id,
						day: next,
						reason: "cleaning",
						leadId: id,
					},
					{ transaction },
				);
			}
		}
		await lead.update({ cleaningMarked: mark }, { transaction });
		return { warnings };
	});
}
