import type { Db } from "@sohala/db";
import { type Like, type Likes, maxLikes } from "@sohala/shared";
import { findShownLenders, findShownListings } from "./catalog";

const idsOf = (likes: Like[], kind: Like["kind"]) =>
	likes.filter((like) => like.kind === kind).map(({ id }) => id);

export async function findLiked(db: Db, likes: Like[]): Promise<Likes> {
	const listingIds = idsOf(likes, "listing");
	const lenderIds = idsOf(likes, "business");
	const listings = listingIds.length
		? await findShownListings(db, { id: listingIds })
		: [];
	const lenders = lenderIds.length ? await findShownLenders(db, lenderIds) : [];
	const items = lenders.length
		? await findShownListings(db, { lenderId: lenders.map(({ id }) => id) })
		: [];
	const saved = <T extends { id: number }>(found: T[], ids: number[]) =>
		ids.flatMap((id) => found.filter((row) => row.id === id));
	return {
		listings: saved(listings, listingIds).map(
			({ id, lenderId, name, category, photos, price }) => ({
				id,
				lenderId,
				name,
				category,
				photo: photos[0] ?? null,
				price,
			}),
		),
		businesses: saved(lenders, lenderIds).map(
			({ id, kind, name, coverPhotoKey, profile }) => {
				const prices = items
					.filter((item) => item.lenderId === id)
					.flatMap(({ price }) => price ?? []);
				const { photos } = profile as { photos?: string[] };
				return {
					id,
					kind,
					name,
					photo: coverPhotoKey ?? photos?.[0] ?? null,
					price: prices.length ? Math.min(...prices) : null,
				};
			},
		),
	};
}

export function saveLikes(
	{ sequelize, User }: Db,
	userId: string,
	change: (likes: Like[]) => Like[],
) {
	return sequelize.transaction(async (transaction) => {
		const user = await User.findByPk(userId, {
			lock: transaction.LOCK.NO_KEY_UPDATE,
			transaction,
			rejectOnEmpty: true,
		});
		const likes = change(user.likes);
		if (likes.length > maxLikes) return null;
		await user.update({ likes }, { transaction });
		return likes;
	});
}

export const without = (likes: Like[], removed: Like) =>
	likes.filter(({ kind, id }) => kind !== removed.kind || id !== removed.id);
