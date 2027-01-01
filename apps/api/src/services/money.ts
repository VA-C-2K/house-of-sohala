import { type Db, Op, type Transaction } from "@sohala/db";
import {
	activeBookingStatuses,
	leadChannels,
	maxPayments,
	type Payment,
	type paymentSchema,
} from "@sohala/shared";
import type { z } from "zod";
import { indiaDay } from "./availability";
import { balanceOf, findLeads } from "./lead";

const lockBooking = (
	{ Lead }: Db,
	id: number,
	lenderId: number,
	transaction: Transaction,
) => Lead.findOne({ where: { id, lenderId }, lock: true, transaction });

const depositHeld = (payments: Payment[]) =>
	payments.reduce((held, { kind, amount }) => {
		if (kind === "deposit") return held + amount;
		return kind === "deposit_returned" ? held - amount : held;
	}, 0);

export function addPayment(
	db: Db,
	lenderId: number,
	userId: string,
	leadId: number,
	{ note, ...input }: z.output<typeof paymentSchema>,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockBooking(db, leadId, lenderId, transaction);
		if (!lead) return null;
		if (!lead.bookedAt) return "not_booked_yet";
		if (input.date > indiaDay()) return "future_date";
		const old = lead.payments ?? [];
		if (old.length >= maxPayments) return "payment_limit";
		const id = Math.max(0, ...old.map((payment) => payment.id)) + 1;
		const payments = [
			...old,
			{ ...input, ...(note && { note }), id, addedBy: userId },
		];
		if (depositHeld(payments) < 0) return "deposit_returned_too_much";
		await lead.update({ payments }, { transaction });
		return { id: lead.id, warnings: [] };
	});
}

export function removePayment(
	db: Db,
	lenderId: number,
	leadId: number,
	paymentId: number,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockBooking(db, leadId, lenderId, transaction);
		const old = lead?.payments ?? [];
		const payments = old.filter((payment) => payment.id !== paymentId);
		if (!lead || payments.length === old.length) return null;
		if (depositHeld(payments) < 0) return "deposit_returned_too_much";
		await lead.update({ payments }, { transaction });
		return { id: lead.id, warnings: [] };
	});
}

export async function findDues(db: Db, lenderId: number) {
	const found = await db.Lead.findAll({
		attributes: ["id", "amount", "payments"],
		where: {
			lenderId,
			status: [...activeBookingStatuses, "completed"],
			amount: { [Op.ne]: null },
		},
		order: [["eventDate", "DESC"]],
		limit: 500,
		raw: true,
	});
	const ids = found
		.filter((lead) => (balanceOf(lead) ?? 0) > 0)
		.map(({ id }) => id);
	const where = { id: ids, lenderId, channel: [...leadChannels] };
	return ids.length > 0 ? findLeads(db, where, ids.length) : [];
}
