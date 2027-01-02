import { type Db, type Lender, type Listing, Op } from "@sohala/db";
import type {
	Person,
	PublicLender,
	PublicListing,
	VendorCategory,
} from "@sohala/shared";
import { indiaDay } from "./availability";
import { findUnpaid } from "./plan";

async function shownLender(db: Db) {
	const today = indiaDay();
	const unpaid = await findUnpaid(db);
	return {
		status: "approved" as const,
		[Op.and]: [
			{
				[Op.or]: [
					{
						plan: "full" as const,
						planStartsOn: { [Op.or]: [{ [Op.is]: null }, { [Op.gt]: today }] },
					},
					{ nextPlan: "full" as const, planStartsOn: { [Op.lte]: today } },
				],
			},
			...(unpaid.length > 0 ? [{ id: { [Op.notIn]: unpaid } }] : []),
		],
	};
}
const shownListing = { status: "live", isPrivate: false } as const;

const ofShownLender = async (db: Db) => ({
	model: db.Lender,
	as: "lender",
	attributes: [],
	where: await shownLender(db),
	required: true,
});

export async function findShownLender(db: Db, id: number) {
	const where = { id, ...(await shownLender(db)) };
	return db.Lender.findOne({ where, raw: true });
}

export async function findShownListings(
	db: Db,
	where: { id?: number | number[]; lenderId?: number | number[] } = {},
) {
	return db.Listing.findAll({
		where: { ...where, ...shownListing },
		include: await ofShownLender(db),
		order: [["id", "DESC"]],
		raw: true,
	});
}

export async function findShownItems(db: Db, ids: number[]) {
	return db.Listing.findAll({
		where: { id: ids, ...shownListing },
		include: [await ofShownLender(db), { model: db.ListingSize, as: "sizes" }],
	});
}

export async function toPublicListings(
	{ ListingSize }: Db,
	listings: Listing[],
): Promise<PublicListing[]> {
	const sizes = await ListingSize.findAll({
		attributes: ["listingId", "size"],
		where: {
			listingId: listings.map(({ id }) => id),
			size: { [Op.ne]: "" },
		},
		order: [["id", "ASC"]],
		raw: true,
	});
	const byListing = new Map<number, string[]>();
	for (const { listingId, size } of sizes) {
		const list = byListing.get(listingId) ?? [];
		list.push(size);
		byListing.set(listingId, list);
	}
	return listings.map((listing) => ({
		id: listing.id,
		lenderId: listing.lenderId,
		name: listing.name,
		category: listing.category,
		person: listing.person,
		type: listing.type,
		colour: listing.colour,
		price: listing.price,
		worth: listing.worth,
		deposit: listing.deposit,
		note: listing.note,
		venue: listing.venue,
		included: listing.included,
		occasions: listing.occasions as PublicListing["occasions"],
		photos: listing.photos,
		sizes: byListing.get(listing.id) ?? [],
		isDemo: listing.isDemo,
	}));
}

export async function findShownLenders(db: Db, ids?: number[]) {
	return db.Lender.findAll({
		where: { ...(ids && { id: ids }), ...(await shownLender(db)) },
		order: [["id", "ASC"]],
		raw: true,
	});
}

export function findOffers({ Listing }: Db, lenderIds: number[]) {
	return Listing.findAll({
		attributes: ["lenderId", "category", "person"],
		where: { lenderId: lenderIds, ...shownListing },
		group: ["lenderId", "category", "person"],
		raw: true,
	});
}

export function toPublicLender(
	lender: Lender,
	offers: { category: VendorCategory; person: Listing["person"] }[],
): PublicLender {
	const { showInstagram, instagram, ...profile } =
		lender.profile as PublicLender["profile"] & { showInstagram?: boolean };
	const people = offers.flatMap(({ person }): Person[] =>
		person === "both" ? ["her", "him"] : person ? [person] : [],
	);
	return {
		id: lender.id,
		kind: lender.kind,
		name: lender.name,
		area: lender.area,
		address: lender.address,
		lat: lender.lat,
		lng: lender.lng,
		coverPhotoKey: lender.coverPhotoKey,
		styles: lender.styles,
		approvedAt: lender.approvedAt?.toISOString() ?? null,
		profile: { ...profile, ...(showInstagram && { instagram }) },
		categories: [...new Set(offers.map(({ category }) => category))],
		people: [...new Set(people)],
		isDemo: lender.isDemo,
	};
}
