import type {
	Person,
	PublicFeedback,
	PublicLender,
	PublicListing,
	PublicReview,
	Rating,
} from "@sohala/shared";

export type Lender = PublicLender & {
	cover?: string;
	photos: string[];
	hidden?: boolean;
	instagramPhotos?: string[];
	rating?: { stars: number; count: number };
	review?: { name: string; text: string };
};

export type Listing = PublicListing & {
	price: number;
	person: Person | "both";
	lender: Lender;
};

export type LenderPage = {
	lender: Lender;
	listings: Listing[];
	feedback?: PublicFeedback[];
	reviews?: PublicReview[];
	rating?: Rating;
};

export function photoPath(key: string) {
	return `/photos/${key}`;
}

export function lenderFrom(lender: PublicLender): Lender {
	const { coverPhotoKey, profile } = lender;
	return {
		...lender,
		cover: coverPhotoKey ? photoPath(coverPhotoKey) : undefined,
		photos: (profile.photos ?? []).map(photoPath),
	};
}

export function listingsFrom(
	listings: PublicListing[],
	lenders: Lender[],
): Listing[] {
	return listings.flatMap((listing) => {
		const { price, person, photos, lenderId } = listing;
		const lender = lenders.find(({ id }) => id === lenderId);
		if (!lender || !price || !person) return [];
		return [
			{ ...listing, price, person, lender, photos: photos.map(photoPath) },
		];
	});
}
