import { type Db, Op, type User } from "@sohala/db";
import {
	answerableStatuses,
	type answerSchema,
	type PublicReview,
} from "@sohala/shared";
import type { z } from "zod";
import { addDays, indiaDay } from "./availability";
import { lockLead } from "./lead";

export const disputed = {
	channel: { [Op.ne]: "shop" },
	status: { [Op.ne]: "cancelled" },
	adminSays: null,
	[Op.or]: [
		{ customerSays: true, lenderSays: false },
		{ customerSays: false, lenderSays: true },
		{ customerSays: true, lenderSays: null },
	],
};

export const publicReview = {
	rating: { [Op.ne]: null },
	[Op.or]: [
		{ adminSays: true },
		{ adminSays: null, lenderSays: true, customerSays: true },
	],
};

export function answerBooked(
	db: Db,
	{ id: customerId, email }: User,
	id: number,
	{ booked, rating, comment }: z.output<typeof answerSchema>,
) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id, customerId }, transaction);
		if (!lead) return null;
		if (!(answerableStatuses as readonly string[]).includes(lead.status)) {
			return "cannot_answer";
		}
		if (addDays(lead.eventDate, lead.days - 1) >= indiaDay()) {
			return "answer_after_event";
		}
		const addsReview =
			lead.customerSays === true &&
			booked &&
			lead.rating === null &&
			rating !== undefined;
		if (lead.customerSays !== null && !addsReview) return "already_answered";
		if (rating !== undefined) {
			const isMember = await db.LenderMember.count({
				where: {
					lenderId: lead.lenderId,
					[Op.or]: [{ userId: customerId }, { email }],
				},
				transaction,
			});
			if (isMember > 0) return "own_review";
		}
		await lead.update(
			{
				customerSays: booked,
				rating: rating ?? null,
				reviewComment: comment || null,
				reviewedAt: rating === undefined ? null : new Date(),
			},
			{ transaction },
		);
		return { warnings: [] };
	});
}

export async function findReviews(
	{ Lead }: Db,
	lenderId: number,
): Promise<PublicReview[]> {
	const leads = await Lead.findAll({
		attributes: ["customerName", "rating", "reviewComment", "reviewedAt"],
		where: { lenderId, ...publicReview },
		order: [["reviewedAt", "DESC"]],
		limit: 50,
		raw: true,
	});
	return leads.map(({ customerName, rating, reviewComment, reviewedAt }) => ({
		name: customerName?.split(" ")[0] ?? "",
		rating: rating as number,
		comment: reviewComment,
		date: new Date(reviewedAt as Date).toISOString(),
	}));
}
