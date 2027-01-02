import { type Db, Op } from "@sohala/db";
import type { ErrorCode, MemberRole } from "@sohala/shared";
import { sendPush } from "./push";

export type Note = {
	type: string;
	body: string;
	link: string | null;
	values: Record<string, string | number | undefined>;
};

export async function notifyUsers(db: Db, userIds: string[], note: Note) {
	try {
		const { values, ...row } = note;
		await db.Notification.bulkCreate(
			userIds.map((userId) => ({ ...row, userId, readAt: null })),
		);
		db.pending.push(sendPush(db, userIds, note).catch(console.error));
	} catch (error) {
		console.error(error);
	}
}

export async function notifyLender(
	db: Db,
	lenderId: number,
	note: Note,
	role: MemberRole[] = ["owner", "staff"],
) {
	const members = await db.LenderMember.findAll({
		attributes: ["userId"],
		where: { lenderId, role, status: "active", userId: { [Op.ne]: null } },
		raw: true,
	});
	const ids = members.map(({ userId }) => userId as string);
	await notifyUsers(db, ids, note);
}

export async function notifyLead(
	db: Db,
	leadId: number,
	to: "lender" | "customer",
	type: string,
	text: string,
) {
	const lead = await db.Lead.findByPk(leadId);
	if (!lead) return;
	const note = {
		type,
		body: `${text}: ${lead.ref}, ${lead.eventDate}`,
		link: `lead/${lead.ref}`,
		values: { ref: lead.ref, date: lead.eventDate },
	};
	if (to === "lender") await notifyLender(db, lead.lenderId, note);
	else if (lead.customerId) await notifyUsers(db, [lead.customerId], note);
}

export async function andTell<R extends ErrorCode | number | object | null>(
	result: R,
	send: () => Promise<void>,
) {
	if (result !== null && typeof result !== "string") await send();
	return result;
}
