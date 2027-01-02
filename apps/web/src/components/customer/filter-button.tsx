import { type Occasion, occasions } from "@sohala/shared";
import { useState } from "react";
import { Actions, Button, IconButton } from "~/components/ui/button";
import { Chips } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import type { Listing } from "~/lib/catalog";
import { type Lang, rupees, t } from "~/lib/i18n";
import { sizes as sizeOrder } from "~/lib/lister-options";
import { useMaybeStore, useStore } from "~/store/store";

export type Filters = {
	category: string[];
	occasions: string[];
	sizes: string[];
	colours: string[];
	areas: string[];
	price: string[];
};

export const noFilters: Filters = {
	category: [],
	occasions: [],
	sizes: [],
	colours: [],
	areas: [],
	price: [],
};

const prices = [1500, 3000, 5000];

export function fitsFilters(outfit: Listing, filters: Filters) {
	const [highest] = filters.price;
	return (
		(filters.category.length === 0 ||
			filters.category.includes(outfit.category)) &&
		(filters.occasions.length === 0 ||
			outfit.occasions.some((name) => filters.occasions.includes(name))) &&
		(filters.sizes.length === 0 ||
			outfit.sizes.some((size) => filters.sizes.includes(size))) &&
		(filters.colours.length === 0 ||
			filters.colours.includes(outfit.colour ?? "")) &&
		(filters.areas.length === 0 ||
			filters.areas.includes(outfit.lender.area)) &&
		(!highest || outfit.price <= Number(highest))
	);
}

type FilterButtonProps = {
	lang: Lang;
	outfits: Listing[];
	filters: Filters;
	onChange: (filters: Filters) => void;
};

export function FilterButton(props: FilterButtonProps) {
	const store = useMaybeStore();
	const [open, setOpen] = useState(false);
	const count = Object.values(props.filters).flat().length;
	if (!store) return null;
	return (
		<span className="relative">
			<IconButton
				label={`${store.say("Filters")}, ${count}`}
				boxed
				onClick={() => setOpen(true)}
			>
				<Icon name="sliders" />
			</IconButton>
			{count > 0 && (
				<span
					aria-hidden="true"
					className="absolute -top-2 -end-2 grid min-h-5 min-w-5 place-items-center rounded-full bg-text px-1 font-bold text-page text-sm leading-none"
				>
					{count}
				</span>
			)}
			{open && <FilterSheet {...props} onClose={() => setOpen(false)} />}
		</span>
	);
}

type FilterSheetProps = FilterButtonProps & { onClose: () => void };

function FilterSheet({
	lang,
	outfits,
	filters,
	onChange,
	onClose,
}: FilterSheetProps) {
	const { say } = useStore();
	const text = t(lang);
	const [draft, setDraft] = useState(filters);
	const sizes = [...new Set(outfits.flatMap((outfit) => outfit.sizes))].sort(
		(one, other) => sizeOrder.indexOf(one) - sizeOrder.indexOf(other),
	);
	const colours = [
		...new Set(outfits.flatMap(({ colour }) => colour || [])),
	].sort();
	const areas = [...new Set(outfits.map(({ lender }) => lender.area))].sort();
	const found = outfits.filter((outfit) => fitsFilters(outfit, draft)).length;

	return (
		<Sheet title={say("Filters")} onClose={onClose}>
			<Chips
				label={text.category}
				options={(["clothes", "jewellery"] as const).map((name) => ({
					value: name,
					text: text[name],
				}))}
				chosen={draft.category}
				onChange={(category) => setDraft({ ...draft, category })}
			/>
			<Chips
				label={text.occasion}
				options={occasions.map((name: Occasion) => ({
					value: name,
					text: text.occasions[name].name,
				}))}
				chosen={draft.occasions}
				onChange={(chosen) => setDraft({ ...draft, occasions: chosen })}
			/>
			{sizes.length > 0 && (
				<Chips
					label={say("Size")}
					options={sizes.map((size) => ({ value: size, text: size }))}
					chosen={draft.sizes}
					onChange={(chosen) => setDraft({ ...draft, sizes: chosen })}
				/>
			)}
			<Chips
				label={text.colour}
				options={colours.map((name) => ({ value: name, text: say(name) }))}
				chosen={draft.colours}
				onChange={(chosen) => setDraft({ ...draft, colours: chosen })}
			/>
			<Chips
				label={say("Area")}
				options={areas.map((name) => ({ value: name, text: say(name) }))}
				chosen={draft.areas}
				onChange={(chosen) => setDraft({ ...draft, areas: chosen })}
			/>
			<Chips
				label={say("Rent per day")}
				single
				options={prices.map((price) => ({
					value: String(price),
					text: say("Up to {price}", { price: rupees(price) }),
				}))}
				chosen={draft.price}
				onChange={(price) => setDraft({ ...draft, price })}
			/>
			<Actions>
				<Button onClick={() => setDraft(noFilters)}>{say("Clear all")}</Button>
				<Button
					variant="main"
					onClick={() => {
						onChange(draft);
						onClose();
					}}
				>
					{say("Show {count} results", { count: found })}
				</Button>
			</Actions>
		</Sheet>
	);
}
