import type { Lender, Listing } from "~/lib/catalog";
import { useMaybeStore } from "~/store/store";

type Catalog = { outfits: Listing[]; lenders: Lender[] | null };

export function useCatalog({ outfits, lenders }: Catalog): Catalog {
	const store = useMaybeStore();
	if (!store || !lenders) return { outfits, lenders };
	const { distance, distances } = store.state;
	const near = lenders.filter(
		({ id, hidden }) => !hidden && (distances?.[id] ?? 0) <= distance,
	);
	const ids = new Set(near.map(({ id }) => id));
	return {
		lenders: near,
		outfits: outfits.filter(({ lender }) => ids.has(lender.id)),
	};
}
