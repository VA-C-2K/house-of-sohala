import type { LenderKind, VendorCategory } from "@sohala/shared";
import type { Listing } from "~/lib/catalog";
import { addDays } from "./dates";
import type {
	ArtistTimes,
	Booking,
	BookingItem,
	CartLine,
	StoreState,
} from "./types";

export const notSure = "?";

export function isService(category: VendorCategory) {
	return category === "feta" || category === "makeup";
}

export function kindOf(category: VendorCategory): LenderKind {
	return category === "feta" || category === "makeup" ? category : "shop";
}

export function listingOf(state: StoreState, id?: number) {
	return state.listings.find((listing) => listing.id === id);
}

export function needsSize(listing?: Listing) {
	return !!listing && listing.sizes.length > 0;
}

export function sizeOf(state: StoreState, listing?: Listing) {
	if (!listing || !needsSize(listing)) return "";
	if (listing.sizes.length === 1) return listing.sizes[0];
	return state.sizes[listing.id] ?? "";
}

export function piecesLeft(
	state: StoreState,
	listing: Listing,
	size: string,
	date: string,
	days: number,
	skip?: Booking,
) {
	const stock = state.stock[`${listing.id}/${size}`];
	if (!stock) return 0;
	const skipped = skip?.items.some(
		(item) => item.listingId === listing.id && (item.size ?? "") === size,
	);
	let left = stock.pieces;
	for (let count = 0; count < days; count++) {
		const day = addDays(date, count);
		const own =
			skip && skipped && day >= skip.date && day < addDays(skip.date, skip.days)
				? 1
				: 0;
		left = Math.min(left, stock.pieces - (stock.out[day] ?? 0) + own);
	}
	return Math.max(0, left);
}

export type Availability =
	| { kind: "pickDate" }
	| { kind: "pickSize" }
	| { kind: "unsure" }
	| { kind: "out" }
	| { kind: "held"; until?: number }
	| { kind: "left"; left: number; size: string; fast: boolean };

export function availabilityOf(
	state: StoreState,
	listing: Listing,
	date = state.date,
	days = state.days,
): Availability {
	const size = sizeOf(state, listing);
	if (!date) return { kind: "pickDate" };
	if (needsSize(listing) && !size) return { kind: "pickSize" };
	const left = (name: string) => piecesLeft(state, listing, name, date, days);
	if (size === notSure) {
		return listing.sizes.some((name) => left(name) > 0)
			? { kind: "unsure" }
			: { kind: "out" };
	}
	const mine = state.bookings.find(
		(booking) =>
			booking.hold === "on" &&
			booking.date === date &&
			booking.items.some(
				(item) => item.listingId === listing.id && (item.size ?? "") === size,
			),
	);
	if (mine) {
		return {
			kind: "held",
			until: mine.status === "Accepted" ? undefined : mine.holdUntil,
		};
	}
	const count = left(size);
	if (count === 0) return { kind: "out" };
	const pieces = state.stock[`${listing.id}/${size}`].pieces;
	return {
		kind: "left",
		left: count,
		size,
		fast: count < pieces && count > 1 && count < 4,
	};
}

export function isBusy(
	{ closedDays, busy }: ArtistTimes,
	date: string,
	time: string,
) {
	const at = `${date}T${time}`;
	return (
		closedDays.includes(date) ||
		busy.some(({ from, to }) => from <= at && at < to)
	);
}

type Wanted = {
	lenderId: number;
	category: VendorCategory;
	items: BookingItem[];
	days: number;
	time?: string;
};

export function isFree(
	state: StoreState,
	{ lenderId, category, items, days, time = state.time }: Wanted,
	date: string,
	skip?: Booking,
) {
	if (isService(category)) {
		const artist = state.artists[lenderId];
		return !artist || !isBusy(artist, date, time);
	}
	return items.every((item) => {
		const listing = listingOf(state, item.listingId);
		if (!listing) return true;
		const sizes =
			needsSize(listing) && (!item.size || item.size === notSure)
				? listing.sizes
				: [item.size ?? ""];
		return sizes.some(
			(size) => piecesLeft(state, listing, size, date, days, skip) > 0,
		);
	});
}

export function lineCost(line: CartLine, days: number) {
	return isService(line.category) ? line.price : line.price * days;
}

export function lineIsOut(state: StoreState, line: CartLine) {
	const lender = state.lenders.find(({ id }) => id === line.lenderId);
	if (!lender || lender.hidden) return true;
	if (isService(line.category)) {
		const artist = state.artists[line.lenderId];
		return !!artist && isBusy(artist, state.date, state.time);
	}
	const listing = listingOf(state, line.listingId);
	return !listing || availabilityOf(state, listing).kind === "out";
}
