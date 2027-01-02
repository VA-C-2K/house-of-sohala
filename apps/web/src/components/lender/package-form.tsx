import { useState } from "react";
import { useNavigate } from "react-router";
import {
	Check,
	Chips,
	NoteField,
	SelectField,
	TextField,
} from "~/components/ui/form";
import { Switch } from "~/components/ui/switch";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { packageOptions } from "~/lib/lister-options";
import { useStore } from "~/store/store";
import type { LenderShop, ShopPackage } from "~/store/types";
import { ListingButtons } from "./listing-buttons";
import { PhotoPicker } from "./photo-picker";

type PackageFormProps = { lang: Lang; shop: LenderShop; old?: ShopPackage };

export function PackageForm({ lang, shop, old }: PackageFormProps) {
	const { say } = useStore();
	const act = useAction();
	const navigate = useNavigate();
	const options =
		shop.category === "makeup" ? packageOptions.makeup : packageOptions.feta;
	const [name, setName] = useState(old?.name ?? "");
	const [kind, setKind] = useState(old?.kind ?? options.kinds[0]);
	const [price, setPrice] = useState(old ? String(old.price) : "");
	const [where, setWhere] = useState(old?.where ?? options.places[0]);
	const [included, setIncluded] = useState(old?.included ?? []);
	const [note, setNote] = useState(old?.note ?? "");
	const [photos, setPhotos] = useState(shop.photos ?? []);
	const [ownPhotos, setOwnPhotos] = useState(true);
	const wasPrivate = !!old && shop.privatePackages.includes(old.name);
	const [isShown, setIsShown] = useState(!wasPrivate);
	const amount = Number(price.replace(/\D/g, ""));
	const taken = shop.packages?.some(
		(item) =>
			item !== old && item.name === name.trim() && item.name !== old?.name,
	);
	const ready = name.trim() && (!isShown || amount > 0) && ownPhotos && !taken;

	async function save() {
		act.runThen(
			{
				type: "savePackage",
				oldName: old?.name,
				item: {
					name: name.trim(),
					kind,
					price: amount,
					where,
					included,
					note,
					details: included.length > 0 ? undefined : old?.details,
				},
				photos,
				isPrivate: !isShown,
			},
			() => navigate(localePath(lang, "/lender/listings")),
		);
	}

	return (
		<form
			className="flex max-w-2xl flex-col gap-6 px-4 pb-6 lg:px-6"
			onSubmit={(event) => {
				event.preventDefault();
				save();
			}}
		>
			<PhotoPicker
				photos={photos}
				hint={say(options.photoHint)}
				onChange={setPhotos}
			/>
			<TextField
				label={say("Package name")}
				placeholder={
					shop.category === "makeup" ? "Bridal makeup" : "Groom feta tying"
				}
				required
				value={name}
				error={
					taken ? say("You already have a package with this name.") : undefined
				}
				onChange={setName}
			/>
			<div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-6">
				<SelectField
					label={say(options.kindLabel)}
					value={kind}
					options={options.kinds.map((item) => ({
						value: item,
						text: say(item),
					}))}
					onChange={setKind}
				/>
				<TextField
					label={say("Price per event (₹)")}
					inputMode="numeric"
					required={isShown}
					value={price}
					onChange={setPrice}
				/>
				<SelectField
					label={say("Where")}
					value={where}
					options={options.places.map((item) => ({
						value: item,
						text: say(item),
					}))}
					onChange={setWhere}
				/>
			</div>
			<Chips
				label={say("What is included")}
				options={options.included.map((item) => ({
					value: item,
					text: say(item),
				}))}
				chosen={included}
				onChange={setIncluded}
			/>
			<NoteField
				label={say("Booking note")}
				value={note}
				hint={say(
					"Shown to customers. You agree the advance with them directly.",
				)}
				onChange={setNote}
			/>
			<Switch
				label={say("Show to customers")}
				on={isShown}
				onChange={setIsShown}
				className="justify-between border-line border-t pt-6 font-bold"
			>
				{say("Show to customers")}
			</Switch>
			<Check
				label={say("I own these photos.")}
				checked={ownPhotos}
				onChange={setOwnPhotos}
			/>
			{!ready && (
				<p className="text-muted text-sm">
					{say("Add a name and price to save.")}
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
						hasBookings: shop.bookedPackages.includes(old.name),
						isPrivate: wasPrivate,
						remove: { type: "deletePackage", name: old.name },
						hide: { type: "showPackage", name: old.name, shown: false },
					}
				}
			/>
		</form>
	);
}
