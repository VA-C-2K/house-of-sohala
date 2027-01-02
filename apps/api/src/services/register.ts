import { type Db, type Lead, Op, type Transaction } from "@sohala/db";
import {
	type itemMoveSchema,
	leadChannels,
	maxBookingDays,
	type shopBookingSchema,
} from "@sohala/shared";
import type { z } from "zod";
import { addDays, indiaDay, slotStatuses } from "./availability";
import { checkRoom, pickItems, saveJobs } from "./booking";
import { isFree } from "./hold";
import { findLeads, lockLead, lockLender, lockSizes } from "./lead";

type ShopBooking = z.output<typeof shopBookingSchema>;
type Move = z.output<typeof itemMoveSchema>["action"];

const findShopBooking = (
	{ Lead }: Db,
	id: number,
	lenderId: number,
	transaction: Transaction,
) =>
	Lead.findOne({
		where: { id, lenderId, channel: "shop" },
		lock: true,
		transaction,
	});

export function saveShopBooking(
	db: Db,
	lenderId: number,
	userId: string,
	leadId: number | null,
	{ name, phone, amount, date, items, jobs, ...input }: ShopBooking,
	parent?: Transaction,
) {
	const { sequelize, BlockedDay, BookingSlot, Lead, LeadItem, Listing } = db;
	return sequelize.transaction({ transaction: parent }, async (transaction) => {
		const old = leadId
			? await findShopBooking(db, leadId, lenderId, transaction)
			: null;
		if (leadId && !old) return null;
		if (old && old.status !== "booked") return "booking_cancelled";
		const lender = await lockLender(db, lenderId, transaction);
		const isShop = lender.kind === "shop";

		const current = old
			? await LeadItem.findAll({
					where: { leadId: old.id },
					include: { model: Listing, as: "listing" },
					transaction,
				})
			: [];
		const picked = await pickItems(db, lenderId, items, transaction);
		if (typeof picked === "string") return picked;
		const rows = items.length > 0 ? picked : current;

		const days = isShop ? input.days : 1;
		const dates = isShop
			? {
					outOn: input.outOn ?? date,
					backOn: input.backOn ?? addDays(date, days - 1),
				}
			: null;
		const isOut = current.some(({ wentOutAt }) => wentOutAt);
		if (
			old &&
			isOut &&
			(items.length > 0 || date !== old.eventDate || dates?.outOn !== old.outOn)
		) {
			return "locked_after_out";
		}
		if (dates) {
			if (rows.length === 0) return "choose_item";
			const skip = old
				? { customerId: null, eventDate: date, leadId: old.id }
				: undefined;
			const problem = await checkRoom(db, rows, dates, skip, transaction);
			if (problem) return problem;
		} else {
			const active = lender.teams.filter((team) => team.active);
			const teams = active.length > 0 ? active.map(({ id }) => id) : [1];
			if (jobs.some(({ teamId }) => !teams.includes(teamId))) {
				return "choose_team";
			}
			if (!old && jobs.length === 0) return "job_required";
		}

		const total = rows.reduce((sum, { price }) => sum + (price ?? 0), 0);
		const values = {
			...dates,
			customerName: name,
			customerPhone: phone,
			amount,
			eventDate: date,
			days,
			listedTotal: total ? total * days : null,
		};
		const moved =
			old !== null &&
			(items.length > 0 || dates?.backOn !== (old.backOn ?? undefined));
		const lead: Lead = old
			? await old.update(
					{ ...values, ...(moved && { cleaningMarked: null }) },
					{ transaction },
				)
			: await Lead.create(
					{
						...values,
						lenderId,
						channel: "shop",
						status: "booked",
						addedBy: userId,
						bookedAt: new Date(),
					},
					{ transaction },
				);
		if (moved) {
			await BlockedDay.destroy({ where: { leadId: lead.id }, transaction });
		}
		if (items.length > 0) {
			await LeadItem.destroy({ where: { leadId: lead.id }, transaction });
			await LeadItem.bulkCreate(
				picked.map((row) => ({
					...row,
					leadId: lead.id,
					holdState: "booked" as const,
				})),
				{ transaction },
			);
		}
		const warnings =
			!isShop && jobs.length > 0
				? await saveJobs(db, lender, lead.id, jobs, transaction)
				: [];
		if (!isShop && date !== old?.eventDate) {
			const where = { leadId: lead.id };
			if ((await BookingSlot.count({ where, transaction })) === 0) {
				return "job_required";
			}
		}
		return { id: lead.id, warnings };
	});
}

export function cancelShopBooking(db: Db, lenderId: number, leadId: number) {
	const { sequelize, BlockedDay, LeadItem } = db;
	return sequelize.transaction(async (transaction) => {
		const lead = await findShopBooking(db, leadId, lenderId, transaction);
		if (!lead) return null;
		if (lead.status !== "booked") return "booking_cancelled";
		const out = await LeadItem.count({
			where: { leadId, wentOutAt: { [Op.ne]: null } },
			transaction,
		});
		if (out > 0) return "already_out";
		await BlockedDay.destroy({ where: { leadId }, transaction });
		await lead.update({ status: "cancelled" }, { transaction });
		return { id: lead.id, warnings: [] };
	});
}

export function moveItem(
	db: Db,
	lenderId: number,
	leadId: number,
	itemId: number,
	action: Move,
) {
	const { sequelize, BlockedDay, LeadItem } = db;
	return sequelize.transaction(async (transaction) => {
		const where = { id: leadId, lenderId, channel: [...leadChannels] };
		const lead = await lockLead(db, where, transaction);
		if (!lead) return null;
		const item = await LeadItem.findOne({
			where: { id: itemId, leadId },
			transaction,
		});
		if (!item) return null;
		const { listingSizeId, wentOutAt, cameBackAt } = item;
		if (listingSizeId === null) return "no_out_items";
		const [size] = await lockSizes(db, [listingSizeId], transaction);
		const warnings: string[] = [];
		const now = new Date();
		let back: Date | null | undefined;

		if (action === "out") {
			if (lead.status !== "booked") {
				return "out_unconfirmed";
			}
			if (wentOutAt) return "already_marked_out";
			await item.update({ wentOutAt: now }, { transaction });
		} else if (action === "back") {
			if (!wentOutAt) return "not_out_yet";
			if (cameBackAt) return "already_back";
			back = now;
		} else if (cameBackAt) {
			back = null;
		} else {
			if (!wentOutAt) return "nothing_to_undo";
			await item.update({ wentOutAt: null }, { transaction });
		}

		if (back !== undefined) {
			await item.update({ cameBackAt: back }, { transaction });
			const due = lead.backOn as string;
			const same = await LeadItem.findAll({
				where: { leadId, listingSizeId },
				transaction,
			});
			if (lead.cleaningMarked) {
				const backs = same.map(({ cameBackAt }) =>
					cameBackAt ? indiaDay(cameBackAt) : due,
				);
				await BlockedDay.update(
					{ day: addDays(backs.sort().at(-1) as string, 1) },
					{
						where: { leadId, listingSizeId, reason: "cleaning" },
						transaction,
					},
				);
			}
			const today = indiaDay();
			const wanted = same.filter(({ cameBackAt }) => !cameBackAt).length;
			const isStillFree =
				back !== null ||
				(size !== undefined &&
					(await isFree(db, size, today, {
						to: [due, today].sort()[1] as string,
						wanted,
						skip: { customerId: null, eventDate: lead.eventDate, leadId },
						transaction,
					})));
			if (!isStillFree) warnings.push("Another booking now needs this piece");
		}
		return { id: lead.id, warnings };
	});
}

export async function setClosedDay(
	{ BlockedDay, BookingSlot, Lead, Lender }: Db,
	lenderId: number,
	date: string,
	closed: boolean,
) {
	const lender = await Lender.findByPk(lenderId, { rejectOnEmpty: true });
	if (lender.kind === "shop") return "artists_only";
	const where = {
		lenderId,
		listingSizeId: null,
		day: date,
		reason: "busy" as const,
		leadId: null,
	};
	const warnings: string[] = [];
	if (!closed) {
		await BlockedDay.destroy({ where });
		return { warnings };
	}
	await BlockedDay.findOrCreate({ where, defaults: where });
	const jobs = await BookingSlot.count({
		where: {
			startsAt: { [Op.lt]: new Date(`${addDays(date, 1)}T00:00:00+05:30`) },
			endsAt: { [Op.gt]: new Date(`${date}T00:00:00+05:30`) },
		},
		include: {
			model: Lead,
			as: "lead",
			where: { lenderId, status: slotStatuses },
			required: true,
		},
	});
	if (jobs > 0) warnings.push(`You already have bookings on ${date}`);
	return { warnings };
}

export async function findRegister(
	db: Db,
	lenderId: number,
	from: string,
	to: string,
) {
	const { Lead, LeadItem, BookingSlot, BlockedDay } = db;
	const status = [...slotStatuses, "completed" as const];
	const own = {
		model: Lead,
		as: "lead",
		attributes: [],
		where: { lenderId, status },
		required: true,
	};
	const dated = await Lead.findAll({
		attributes: ["id", "eventDate", "days", "backOn"],
		where: {
			lenderId,
			status,
			[Op.or]: [
				{ outOn: { [Op.lte]: to }, backOn: { [Op.gte]: from } },
				{
					outOn: null,
					eventDate: {
						[Op.between]: [addDays(from, -maxBookingDays), to],
					},
				},
			],
		},
		raw: true,
	});
	const jobs = await BookingSlot.findAll({
		attributes: ["leadId"],
		where: {
			startsAt: { [Op.lt]: new Date(`${addDays(to, 1)}T00:00:00+05:30`) },
			endsAt: { [Op.gt]: new Date(`${from}T00:00:00+05:30`) },
		},
		include: own,
		raw: true,
	});
	const out = await LeadItem.findAll({
		attributes: ["leadId"],
		where: { wentOutAt: { [Op.ne]: null }, cameBackAt: null },
		include: own,
		raw: true,
	});
	const ids = new Set([
		...dated
			.filter(
				({ backOn, eventDate, days }) =>
					backOn !== null || addDays(eventDate, days - 1) >= from,
			)
			.map(({ id }) => id),
		...jobs.map(({ leadId }) => leadId),
		...out.map(({ leadId }) => leadId),
	]);
	const where = { id: [...ids], lenderId, channel: [...leadChannels] };
	const bookings = ids.size > 0 ? await findLeads(db, where, ids.size) : [];
	const closed = await BlockedDay.findAll({
		where: {
			lenderId,
			listingSizeId: null,
			day: { [Op.between]: [from, to] },
		},
		order: [["day", "ASC"]],
		raw: true,
	});
	return { bookings, closedDays: closed.map(({ day }) => day) };
}
