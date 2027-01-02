import { type Db, type Feedback, Op, type User } from "@sohala/db";
import {
	type feedbackSchema,
	maxFeedbackPerDay,
	type PublicFeedback,
} from "@sohala/shared";
import type { z } from "zod";
import type { AppEnv } from "../types";
import { indiaDay } from "./availability";
import { findShownLender, findShownListings } from "./catalog";
import { publicReview } from "./review";

type Photo = { bytes: ArrayBuffer; contentType: string };
type Photos = AppEnv["Bindings"]["PHOTOS"];

async function withBooked(
	{ Lead }: Db,
	rows: Feedback[],
): Promise<(Feedback & { booked: boolean })[]> {
	const past = rows.length
		? await Lead.findAll({
				attributes: ["lenderId", "customerId"],
				where: {
					lenderId: rows.map(({ lenderId }) => lenderId),
					customerId: rows.map(({ userId }) => userId),
					bookedAt: { [Op.ne]: null },
					adminSays: { [Op.not]: false },
					status: { [Op.ne]: "cancelled" },
					eventDate: { [Op.lt]: indiaDay() },
				},
				raw: true,
			})
		: [];
	const booked = new Set(
		past.map(({ lenderId, customerId }) => `${lenderId}:${customerId}`),
	);
	return rows.map((row) =>
		Object.assign(row, { booked: booked.has(`${row.lenderId}:${row.userId}`) }),
	);
}

const toPublicFeedback = (
	row: Feedback & { booked: boolean },
): PublicFeedback => ({
	id: row.id,
	listingId: row.listingId,
	itemName: row.listing?.name ?? null,
	name: row.user?.name.split(" ")[0] ?? "",
	rating: row.rating,
	comment: row.comment,
	photos: row.photos,
	booked: row.booked,
	date: row.createdAt.toISOString(),
});

const shownWith = ({ User, Listing }: Db) => [
	{ model: User, as: "user", attributes: ["name"] },
	{
		model: Listing,
		as: "listing",
		attributes: ["name"],
		where: { status: "live", isPrivate: false },
		required: false,
	},
];

export async function findRating(
	db: Db,
	where: { lenderId: number } | { listingId: number },
) {
	const rows = await db.Feedback.findAll({
		attributes: ["lenderId", "userId", "rating", "createdAt"],
		where: { ...where, hiddenAt: null },
		raw: true,
	});
	const stars = (await withBooked(db, rows))
		.filter(({ booked }) => booked)
		.map(({ userId, rating, createdAt }) => ({
			by: userId,
			rating,
			at: createdAt,
		}));
	if ("lenderId" in where) {
		const leads = await db.Lead.findAll({
			attributes: ["customerId", "rating", "reviewedAt"],
			where: { ...where, ...publicReview },
			raw: true,
		});
		for (const { customerId, rating, reviewedAt } of leads) {
			stars.push({
				by: customerId as string,
				rating: rating as number,
				at: reviewedAt as Date,
			});
		}
	}
	stars.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
	const newest = [
		...new Map(stars.map(({ by, rating }) => [by, rating])).values(),
	];
	const count = newest.length;
	const sum = newest.reduce((total, rating) => total + rating, 0);
	return { stars: count ? Math.round((sum / count) * 10) / 10 : 0, count };
}

export async function findFeedback(
	db: Db,
	where: { lenderId: number } | { listingId: number },
) {
	const rows = await db.Feedback.findAll({
		where: { ...where, hiddenAt: null },
		include: shownWith(db),
		order: [["createdAt", "DESC"]],
		limit: 50,
	});
	return (await withBooked(db, rows)).map(toPublicFeedback);
}

export async function findReported(db: Db) {
	const rows = await db.Feedback.findAll({
		where: { hiddenAt: null, reportedBy: { [Op.ne]: [] } },
		include: [
			...shownWith(db),
			{ model: db.Lender, as: "lender", attributes: ["id", "name"] },
		],
		order: [["createdAt", "ASC"]],
		limit: 100,
	});
	return (await withBooked(db, rows)).map((row) => ({
		...toPublicFeedback(row),
		reports: row.reportedBy.length,
		lender: { id: row.lenderId, name: row.lender?.name ?? "" },
	}));
}

async function findTarget(
	db: Db,
	{ kind, id }: z.output<typeof feedbackSchema>,
) {
	if (kind === "business") {
		const lender = await findShownLender(db, id);
		return lender && { lenderId: lender.id, listingId: null };
	}
	const [listing] = await findShownListings(db, { id });
	return listing && { lenderId: listing.lenderId, listingId: listing.id };
}

export async function removePhotos(bucket: Photos, keys: string[]) {
	for (const key of keys) await bucket.delete(key);
}

export async function saveFeedback(
	db: Db,
	bucket: Photos,
	{ id: userId, email }: User,
	input: z.output<typeof feedbackSchema>,
	files: Photo[],
) {
	const target = await findTarget(db, input);
	if (!target) {
		return input.kind === "listing" ? "item_not_found" : "shop_not_found";
	}
	const isMember = await db.LenderMember.count({
		where: {
			lenderId: target.lenderId,
			[Op.or]: [{ userId }, { email }],
		},
	});
	if (isMember > 0) return "own_review";

	const saved = await db.sequelize.transaction(async (transaction) => {
		await db.User.findByPk(userId, {
			lock: transaction.LOCK.NO_KEY_UPDATE,
			transaction,
		});
		const where = { userId, ...target };
		const old = await db.Feedback.findOne({ where, transaction });
		if (old?.hiddenAt) return "feedback_hidden";
		const today = new Date(`${indiaDay()}T00:00:00+05:30`);
		const made = await db.Feedback.count({
			where: { userId, createdAt: { [Op.gte]: today } },
			transaction,
		});
		if (!old && made >= maxFeedbackPerDay) return "feedback_limit";

		const photos: string[] = [];
		for (const { bytes, contentType } of files) {
			const key = `feedback/${crypto.randomUUID()}`;
			await bucket.put(key, bytes, { httpMetadata: { contentType } });
			photos.push(key);
		}
		const values = {
			...where,
			rating: input.rating,
			comment: input.comment || null,
			photos,
			createdAt: new Date(),
		};
		const replaced = old?.photos ?? [];
		const row = old
			? await old.update(values, { transaction })
			: await db.Feedback.create(
					{ ...values, hiddenAt: null },
					{ transaction },
				);
		return { id: row.id, replaced };
	});
	if (typeof saved === "string") return saved;

	await removePhotos(bucket, saved.replaced);
	const row = await db.Feedback.findByPk(saved.id, {
		include: shownWith(db),
		rejectOnEmpty: true,
	});
	const [found] = (await withBooked(db, [row])).map(toPublicFeedback);
	return found as PublicFeedback;
}

export function reportFeedback(
	{ sequelize, Feedback }: Db,
	id: number,
	userId: string,
) {
	return sequelize.transaction(async (transaction) => {
		const row = await Feedback.findOne({
			where: { id, hiddenAt: null },
			lock: true,
			transaction,
		});
		if (!row) return false;
		if (!row.reportedBy.includes(userId)) {
			await row.update(
				{ reportedBy: [...row.reportedBy, userId] },
				{ transaction },
			);
		}
		return true;
	});
}
