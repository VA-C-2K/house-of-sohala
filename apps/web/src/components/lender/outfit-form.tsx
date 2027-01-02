import { occasions } from "@sohala/shared";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Choice } from "~/components/ui/choice";
import {
	Check,
	Chips,
	NoteField,
	SelectField,
	Stepper,
	TextField,
} from "~/components/ui/form";
import { Switch } from "~/components/ui/switch";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath, t } from "~/lib/i18n";
import { jewelleryParts, outfitKinds, sizes } from "~/lib/lister-options";
import { useStore } from "~/store/store";
import type { LenderListing, LenderShop, SizeStock } from "~/store/types";
import { ListingButtons } from "./listing-buttons";
import { PhotoPicker } from "./photo-picker";

const emptyStock: SizeStock = {
	pieces: 1,
	closed: false,
	booked: [],
};

function digits(text: string) {
	return Number(text.replace(/\D/g, ""));
}

function countOf(days: string[], day: string) {
	return days.filter((item) => item === day).length;
}

const gridClass = "grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-6 lg:grid-cols-3";

type OutfitFormProps = { lang: Lang; shop: LenderShop; old?: LenderListing };

export function OutfitForm({ lang, shop, old }: OutfitFormProps) {
	const { say } = useStore();
	const act = useAction();
	const navigate = useNavigate();
	const text = t(lang);
	const [category, setCategory] = useState(
		old?.category ?? (shop.category === "jewellery" ? "jewellery" : "clothes"),
	);
	const clothes = category === "clothes";
	const kinds = outfitKinds[category];
	const [form, setForm] = useState({
		name: old?.name ?? "",
		kind: old?.kind ?? kinds[0],
		code: old?.code ?? "",
		price: old?.price ? String(old.price) : "",
		worth: old?.worth ? String(old.worth) : "",
		colour: old?.colour ?? "",
		deposit: old?.deposit ? String(old.deposit) : "",
		note: old?.note ?? "",
	});
	const [person, setPerson] = useState(
		old?.person ?? shop.people?.[0] ?? "her",
	);
	const [photos, setPhotos] = useState(old?.photos ?? []);
	const [chosenSizes, setChosenSizes] = useState(old?.sizes ?? []);
	const [parts, setParts] = useState(old?.parts ?? []);
	const [chosenOccasions, setChosenOccasions] = useState<string[]>(
		old?.occasions ?? [],
	);
	const [stock, setStock] = useState(old?.stock ?? {});
	const [ownPhotos, setOwnPhotos] = useState(true);
	const [isShown, setIsShown] = useState(!old?.isPrivate);
	const stockSizes = clothes ? chosenSizes : [""];
	const set = (field: keyof typeof form) => (value: string) =>
		setForm({ ...form, [field]: value });
	const ready =
		form.name.trim() &&
		stockSizes.length > 0 &&
		(!isShown || (digits(form.price) > 0 && photos.length > 0 && ownPhotos));

	async function save() {
		act.runThen(
			{
				type: "saveListing",
				listing: {
					...form,
					id: old?.id,
					name: form.name.trim(),
					code: form.code.trim(),
					isPrivate: !isShown,
					category,
					person,
					price: digits(form.price),
					worth: digits(form.worth),
					deposit: digits(form.deposit),
					occasions: occasions.filter((name) => chosenOccasions.includes(name)),
					sizes: clothes ? chosenSizes : [],
					parts: clothes ? undefined : parts,
					photos,
					stock: Object.fromEntries(
						stockSizes.map((size) => [size, stock[size] ?? emptyStock]),
					),
				},
			},
			() => navigate(localePath(lang, "/lender/listings")),
		);
	}

	return (
		<form
			className="flex flex-col gap-6 px-4 pb-6 lg:px-6"
			onSubmit={(event) => {
				event.preventDefault();
				save();
			}}
		>
			{!old && (
				<div className="self-start">
					<Choice
						label={say("Type")}
						options={["clothes", "jewellery"]}
						names={text}
						value={category}
						onChange={(next) => {
							setCategory(next);
							setForm({ ...form, kind: outfitKinds[next][0] });
						}}
					/>
				</div>
			)}
			<TextField
				label={say("Name")}
				placeholder={clothes ? "White silk sherwani" : "Kundan bridal set"}
				required
				value={form.name}
				onChange={set("name")}
			/>
			<div className={gridClass}>
				<SelectField
					label={say("Type")}
					value={form.kind}
					options={kinds.map((name) => ({ value: name, text: say(name) }))}
					onChange={set("kind")}
				/>
				<SelectField
					label={say("For")}
					value={person}
					options={[
						{ value: "her", text: text.her },
						{ value: "him", text: text.him },
						{ value: "both", text: say("Both") },
					]}
					onChange={(value) =>
						setPerson(value === "him" || value === "both" ? value : "her")
					}
				/>
				<TextField
					label={say("Item code")}
					value={form.code}
					onChange={set("code")}
				/>
				<TextField
					label={say("Rent per day (₹)")}
					inputMode="numeric"
					required={isShown}
					value={form.price}
					onChange={set("price")}
				/>
			</div>
			{clothes ? (
				<Chips
					label={say("Sizes")}
					options={sizes.map((size) => ({
						value: size,
						text: say(size),
					}))}
					chosen={chosenSizes}
					onChange={(next) =>
						setChosenSizes(sizes.filter((size) => next.includes(size)))
					}
				/>
			) : (
				<Chips
					label={say("Pieces in the set")}
					options={jewelleryParts.map((name) => ({
						value: name,
						text: say(name),
					}))}
					chosen={parts}
					onChange={setParts}
				/>
			)}
			<StockFields sizes={stockSizes} stock={stock} onChange={setStock} />
			<Switch
				label={say("Show to customers")}
				on={isShown}
				onChange={setIsShown}
				className="justify-between border-line border-t pt-6 font-bold"
			>
				{say("Show to customers")}
			</Switch>
			{isShown && (
				<>
					<PhotoPicker
						photos={photos}
						hint={say(
							clothes
								? "One full view, one close-up of the work, one worn."
								: "One full set, one close-up of the stones, one worn.",
						)}
						onChange={setPhotos}
					/>
					<div className={gridClass}>
						<TextField
							label={say("Colour")}
							value={form.colour}
							onChange={set("colour")}
						/>
						<TextField
							label={say("Price if bought (₹)")}
							inputMode="numeric"
							value={form.worth}
							onChange={set("worth")}
						/>
						<TextField
							label={say("Deposit (₹)")}
							inputMode="numeric"
							value={form.deposit}
							onChange={set("deposit")}
						/>
					</div>
					<Chips
						label={text.occasion}
						options={occasions.map((name) => ({
							value: name,
							text: text.occasions[name].name,
						}))}
						chosen={chosenOccasions}
						onChange={setChosenOccasions}
					/>
					<NoteField
						label={say("Deposit and damage note")}
						value={form.note}
						hint={say(
							"Shown to customers. You collect the deposit at your shop.",
						)}
						onChange={set("note")}
					/>
					<Check
						label={say("I own these photos.")}
						checked={ownPhotos}
						onChange={setOwnPhotos}
					/>
				</>
			)}
			{!ready && (
				<p className="text-muted text-sm">
					{say(
						isShown
							? "Add a photo, name, rent and size to show it to customers."
							: "Add a name and size to save.",
					)}
				</p>
			)}
			<ListingButtons
				lang={lang}
				ready={!!ready}
				status={act.status}
				error={act.error}
				item={
					old && {
						name: old.name,
						hasBookings: old.hasBookings,
						isPrivate: old.isPrivate,
						remove: { type: "deleteListing", id: old.id },
						hide: { type: "showListing", id: old.id, shown: false },
					}
				}
			/>
		</form>
	);
}

type StockFieldsProps = {
	sizes: string[];
	stock: Record<string, SizeStock>;
	onChange: (stock: Record<string, SizeStock>) => void;
};

function StockFields({ sizes, stock, onChange }: StockFieldsProps) {
	const { say } = useStore();
	const stockOf = (name: string) => stock[name] ?? emptyStock;
	const change = (name: string, part: Partial<SizeStock>) =>
		onChange({ ...stock, [name]: { ...stockOf(name), ...part } });

	return (
		<div className="max-w-xl">
			<p className="font-bold text-sm">{say("Pieces")}</p>
			{sizes.length === 0 && (
				<p className="mt-2 text-muted text-sm">
					{say("Choose the sizes first.")}
				</p>
			)}
			{sizes.map((name) => {
				const item = stockOf(name);
				const mostBooked = Math.max(
					1,
					...item.booked.map((day) => countOf(item.booked, day)),
				);
				return (
					<div
						key={name}
						className="flex items-center gap-2 border-line border-b py-2"
					>
						<b className="grow text-sm">{say(name || "Pieces")}</b>
						<Stepper
							value={item.pieces}
							text={String(item.pieces)}
							min={mostBooked}
							max={20}
							lessLabel={say("Fewer pieces")}
							moreLabel={say("More pieces")}
							onChange={(count) => change(name, { pieces: count })}
						/>
						<button
							type="button"
							aria-pressed={!item.closed}
							onClick={() => change(name, { closed: !item.closed })}
							className="press min-h-12 min-w-28 cursor-pointer rounded-full px-4 text-sm ring-1 ring-line aria-pressed:bg-good aria-pressed:text-good-text aria-pressed:ring-0"
						>
							{say(item.closed ? "Unavailable" : "Available")}
						</button>
					</div>
				);
			})}
		</div>
	);
}
