import { type Db, type Lender, type Listing, Op } from "@sohala/db";
import type {
	Person,
	PublicLender,
	PublicListing,
	VendorCategory,
} from "@sohala/shared";

const shownLender = { status: "approved", plan: "full" } as const;
const shownListing = { status: "live", isPrivate: false } as const;

const ofShownLender = ({ Lender }: Db) => ({
	model: Lender,
	as: "lender",
	attributes: [],
	where: shownLender,
	required: true,
});

export function findShownLender(db: Db, id: number) {
	return db.Lender.findOne({ where: { id, ...shownLender }, raw: true });
}

export function findShownListings(
	db: Db,
	where: { id?: number | number[]; lenderId?: number } = {},
) {
	return db.Listing.findAll({
		where: { ...where, ...shownListing },
		include: ofShownLender(db),
		order: [["id", "DESC"]],
		raw: true,
	});
}

export function findShownItems(db: Db, ids: number[]) {
	return db.Listing.findAll({
		where: { id: ids, ...shownListing },
		include: [ofShownLender(db), { model: db.ListingSize, as: "sizes" }],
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
	}));
}

export function findShownLenders({ Lender }: Db) {
	return Lender.findAll({
		where: shownLender,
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
	};
}
