import type { Db, Listing, Transaction } from "@sohala/db";
import type { BusinessListing, ListingInput } from "@sohala/shared";
import { indiaDay, takenDays } from "./availability";

const withSizes = ({ ListingSize }: Db) => ({
	model: ListingSize,
	as: "sizes",
});

export function listListings(db: Db, lenderId: number) {
	return db.Listing.findAll({
		where: { lenderId },
		include: withSizes(db),
		order: [["id", "DESC"]],
	});
}

export function findListing(db: Db, lenderId: number, id: number) {
	return db.Listing.findOne({
		where: { id, lenderId },
		include: withSizes(db),
	});
}

export function saveListing(
	db: Db,
	listing: Listing | null,
	lenderId: number,
	{ sizes, ...values }: ListingInput,
	parent?: Transaction,
) {
	const { sequelize, Listing, ListingSize } = db;
	const options = { transaction: parent };
	return sequelize.transaction(options, async (transaction) => {
		const rows = listing?.sizes ?? [];
		const lowered = rows.filter((row) =>
			sizes.some(
				({ size, pieces }) => size === row.size && pieces < row.pieces,
			),
		);
		if (lowered.length > 0) {
			const ids = lowered.map(({ id }) => id);
			await ListingSize.findAll({
				where: { id: ids },
				order: [["id", "ASC"]],
				lock: true,
				transaction,
			});
			const taken = await takenDays(db, ids, indiaDay(), { transaction });
			const isShort = lowered.some((row) => {
				const { pieces } = sizes.find(({ size }) => size === row.size) ?? row;
				return pieces < Math.max(0, ...(taken.get(row.id)?.values() ?? []));
			});
			if (isShort) return null;
		}
		const saved = listing
			? await listing.update(values, { transaction })
			: await Listing.create(
					{ ...values, work: null, lenderId },
					{ transaction },
				);
		for (const size of sizes) {
			const row = rows.find((item) => item.size === size.size);
			if (row) await row.update(size, { transaction });
			else {
				await ListingSize.create(
					{ ...size, listingId: saved.id },
					{ transaction },
				);
			}
		}
		for (const row of rows) {
			if (!sizes.some((size) => size.size === row.size)) {
				await row.destroy({ transaction });
			}
		}
		return saved.id;
	});
}

export function toBusinessListing(listing: Listing): BusinessListing {
	return {
		id: listing.id,
		name: listing.name,
		category: listing.category,
		person: listing.person,
		type: listing.type,
		colour: listing.colour,
		code: listing.code,
		isPrivate: listing.isPrivate,
		status: listing.status === "paused" ? "paused" : "live",
		price: listing.price,
		worth: listing.worth,
		deposit: listing.deposit,
		note: listing.note,
		venue: listing.venue,
		included: listing.included,
		occasions: listing.occasions as BusinessListing["occasions"],
		photos: listing.photos,
		sizes: (listing.sizes ?? []).map(({ size, pieces, isAvailable }) => ({
			size,
			pieces,
			isAvailable,
		})),
	};
}
