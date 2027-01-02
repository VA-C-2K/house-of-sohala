import type { Occasion, VendorCategory } from "@sohala/shared";
import clothesHer from "~/assets/clothes-her.webp";
import clothesHerSmall from "~/assets/clothes-her-small.webp";
import clothesHim from "~/assets/clothes-him.webp";
import clothesHimSmall from "~/assets/clothes-him-small.webp";
import feta from "~/assets/feta.webp";
import fetaSmall from "~/assets/feta-small.webp";
import jewelleryHer from "~/assets/jewellery-her.webp";
import jewelleryHerSmall from "~/assets/jewellery-her-small.webp";
import jewelleryHim from "~/assets/jewellery-him.webp";
import jewelleryHimSmall from "~/assets/jewellery-him-small.webp";
import makeup from "~/assets/makeup.webp";
import makeupSmall from "~/assets/makeup-small.webp";
import engagement from "~/assets/occasions/engagement.webp";
import haldi from "~/assets/occasions/haldi.webp";
import mehendi from "~/assets/occasions/mehendi.webp";
import navratri from "~/assets/occasions/navratri.webp";
import reception from "~/assets/occasions/reception.webp";
import sangeet from "~/assets/occasions/sangeet.webp";
import wedding from "~/assets/occasions/wedding.webp";
import type { Lender, Listing } from "~/lib/catalog";
import { outfitPaths } from "./paths";
import type { Person } from "./preferences";

export const categoryPaths: Record<VendorCategory, string> = {
	clothes: outfitPaths.clothes,
	jewellery: outfitPaths.jewellery,
	feta: "/feta-artists",
	makeup: "/makeup-artists",
};

export const storePaths: Record<VendorCategory, string> = {
	clothes: "/stores?type=clothes",
	jewellery: "/stores?type=jewellery",
	feta: "/feta-artists",
	makeup: "/makeup-artists",
};

type PhotoSet = Record<Person, Partial<Record<VendorCategory, string>>>;

export const categoryPhotos: PhotoSet = {
	her: { clothes: clothesHer, jewellery: jewelleryHer, makeup },
	him: { clothes: clothesHim, jewellery: jewelleryHim, feta },
};

export const smallPhotos: PhotoSet = {
	her: {
		clothes: clothesHerSmall,
		jewellery: jewelleryHerSmall,
		makeup: makeupSmall,
	},
	him: {
		clothes: clothesHimSmall,
		jewellery: jewelleryHimSmall,
		feta: fetaSmall,
	},
};

export function categoriesFor(person: Person) {
	return Object.keys(categoryPhotos[person]) as VendorCategory[];
}

export function categoriesOf({ kind, categories }: Lender): VendorCategory[] {
	return kind === "shop" ? categories : [kind];
}

export function serves(lender: Lender, person: Person) {
	const categories = categoriesOf(lender);
	const { people } = lender;
	return (
		(categories.length === 0 ||
			categories.some((name) => categoriesFor(person).includes(name))) &&
		(people.length === 0 || people.includes(person))
	);
}

export function isFor(listing: Listing, person: Person) {
	return listing.person === person || listing.person === "both";
}

export const occasionPhotos: Record<Occasion, string> = {
	wedding,
	engagement,
	mehendi,
	haldi,
	sangeet,
	reception,
	navratri,
};
