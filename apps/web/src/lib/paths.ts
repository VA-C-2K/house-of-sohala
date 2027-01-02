import { type Occasion, occasions } from "@sohala/shared";

export type OutfitPage = "search" | "clothes" | "jewellery" | Occasion;

export const outfitPaths: Record<OutfitPage, string> = {
	search: "/search",
	clothes: "/wedding-clothes-on-rent",
	jewellery: "/wedding-jewellery-on-rent",
	wedding: "/wedding-outfits-on-rent",
	engagement: "/engagement-outfits-on-rent",
	mehendi: "/mehendi-dress-on-rent",
	haldi: "/haldi-dress-on-rent",
	sangeet: "/sangeet-dress-on-rent",
	reception: "/reception-outfits-on-rent",
	navratri: "/navratri-dress-on-rent",
};

export function outfitPageFor(path: string) {
	const pages = Object.keys(outfitPaths) as OutfitPage[];
	return pages.find((page) => outfitPaths[page] === path) ?? "search";
}

export function occasionFor(page: OutfitPage) {
	return occasions.find((occasion) => occasion === page);
}

type Named = { id: number; name: string };

function slug({ id, name }: Named) {
	const words = name.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
	return [...words, id].join("-");
}

export function outfitPath(listing: Named) {
	return `/outfits/${slug(listing)}`;
}

export function shopPath(vendor: Named) {
	return `/shops/${slug(vendor)}`;
}

export function idFrom(slug: string) {
	return Number(slug.split("-").at(-1));
}
