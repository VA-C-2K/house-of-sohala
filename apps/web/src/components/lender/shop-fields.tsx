import { type LenderKind, lenderKinds, type Team } from "@sohala/shared";
import googleMapsLogo from "~/assets/google-maps.svg";
import instagramLogo from "~/assets/instagram.svg";
import whatsappLogo from "~/assets/whatsapp.svg";
import { Choice } from "~/components/ui/choice";
import { Chips, Stepper, TextField } from "~/components/ui/form";
import { artistStyles, kindNames } from "~/lib/lister-options";
import { isService, kindOf } from "~/store/rules";
import { useStore } from "~/store/store";
import type { ShopForm } from "~/store/types";

export const emptyShop: ShopForm = {
	name: "",
	category: "clothes",
	area: "",
	address: "",
	phone: "",
	whatsapp: "",
	instagram: "",
	showInstagram: false,
	teams: [{ id: 1, name: "", active: true }],
};

type ShopFieldsProps = {
	shop: ShopForm;
	isNew?: boolean;
	onChange: (shop: ShopForm) => void;
};

function numberFrom(text: string) {
	return Number(text.replace(/\D/g, "")) || undefined;
}

export function ShopFields({ shop, isNew, onChange }: ShopFieldsProps) {
	const { say } = useStore();
	const service = isService(shop.category);
	const change = (part: Partial<ShopForm>) => onChange({ ...shop, ...part });
	const phoneError = (phone: string) =>
		isNew && phone && !isPhone(phone) ? say("Enter 10 digits.") : undefined;
	const kind = kindOf(shop.category);
	const kindTexts: Record<LenderKind, string> = {
		shop: "Clothes, jewellery or both. You choose the type on each item.",
		makeup: "Packages with a price, and photos of your work.",
		feta: "Packages with a price, and photos of your work.",
	};

	return (
		<div className="flex flex-col gap-6">
			{isNew && (
				<div className="flex flex-col gap-2">
					<p className="font-bold text-sm">{say("What do you list?")}</p>
					<div className="self-start">
						<Choice
							label={say("What do you list?")}
							options={lenderKinds}
							names={{
								shop: say(kindNames.shop),
								makeup: say(kindNames.makeup),
								feta: say(kindNames.feta),
							}}
							value={kind}
							onChange={(next) =>
								change({
									category: next === "shop" ? "clothes" : next,
									styles: [],
								})
							}
						/>
					</div>
					<p className="text-muted text-sm">{say(kindTexts[kind])}</p>
				</div>
			)}
			<div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
				<TextField
					label={say(isNew && !service ? "Shop name" : "Business name")}
					required
					value={shop.name}
					onChange={(name) => change({ name })}
				/>
				<TextField
					label={say("Phone")}
					type="tel"
					inputMode="numeric"
					maxLength={10}
					required
					value={shop.phone}
					error={phoneError(shop.phone)}
					onChange={(phone) => change({ phone })}
				/>
				<TextField
					label="WhatsApp"
					icon={whatsappLogo}
					type="tel"
					inputMode="numeric"
					maxLength={10}
					value={shop.whatsapp}
					error={phoneError(shop.whatsapp)}
					onChange={(whatsapp) => change({ whatsapp })}
				/>
				<TextField
					label="Instagram"
					icon={instagramLogo}
					autoCapitalize="none"
					spellCheck={false}
					value={shop.instagram ?? ""}
					onChange={(instagram) =>
						change({ instagram: instagram.replace(/^@/, "") })
					}
				/>
				{isNew && (
					<TextField
						label={say("Area")}
						required
						value={shop.area}
						onChange={(area) => change({ area })}
					/>
				)}
				{service && (
					<>
						<TextField
							label={say("Years of experience")}
							inputMode="numeric"
							maxLength={2}
							value={String(shop.years ?? "")}
							onChange={(text) => change({ years: numberFrom(text) })}
						/>
						<TextField
							label={say("Team size")}
							inputMode="numeric"
							maxLength={3}
							value={String(shop.team ?? "")}
							onChange={(text) => change({ team: numberFrom(text) })}
						/>
						<TextField
							label={say("Travel area (km)")}
							inputMode="numeric"
							maxLength={3}
							value={String(shop.travelKm ?? "")}
							onChange={(text) => change({ travelKm: numberFrom(text) })}
						/>
					</>
				)}
			</div>
			{service && (
				<>
					<TeamsField
						teams={shop.teams}
						onChange={(teams) => change({ teams })}
					/>
					<Chips
						label={say("Styles")}
						options={artistStyles[
							shop.category === "makeup" ? "makeup" : "feta"
						].map((name) => ({ value: name, text: say(name) }))}
						chosen={shop.styles ?? []}
						onChange={(styles) => change({ styles })}
					/>
				</>
			)}
			<TextField
				label={say(service ? "Address" : "Shop address")}
				value={shop.address ?? ""}
				hint={
					isNew ? undefined : say("Changing your address needs a new approval.")
				}
				onChange={(address) => change({ address })}
			/>
			{!isNew && (
				<div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
					<TextField
						label={say("Google Maps link")}
						icon={googleMapsLogo}
						type="url"
						value={shop.mapsLink ?? ""}
						onChange={(mapsLink) => change({ mapsLink })}
					/>
					<TextField
						label={say("Opening hours")}
						value={shop.hours ?? ""}
						onChange={(hours) => change({ hours })}
					/>
				</div>
			)}
		</div>
	);
}

export function isPhone(phone: string) {
	return phone.replace(/\D/g, "").length === 10;
}

type TeamsFieldProps = { teams: Team[]; onChange: (teams: Team[]) => void };

function TeamsField({ teams, onChange }: TeamsFieldProps) {
	const { say } = useStore();
	const working = teams.filter(({ active }) => active);

	function setCount(count: number) {
		const next = teams.map((team, index) => ({
			...team,
			active: index < count,
		}));
		if (count > teams.length) {
			const id = Math.max(0, ...teams.map((team) => team.id)) + 1;
			next.push({
				id,
				name: say("Team {number}", { number: id }),
				active: true,
			});
		}
		onChange(next);
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<span className="font-bold text-sm">
					{say("How many teams can work at the same time?")}
				</span>
				<Stepper
					value={working.length}
					text={String(working.length)}
					min={1}
					max={50}
					lessLabel={say("Fewer teams")}
					moreLabel={say("More teams")}
					onChange={setCount}
				/>
			</div>
			{working.length > 1 &&
				working.map((team) => (
					<TextField
						key={team.id}
						label={say("Team {number}", { number: team.id })}
						value={team.name}
						onChange={(name) =>
							onChange(
								teams.map((item) =>
									item.id === team.id ? { ...item, name } : item,
								),
							)
						}
					/>
				))}
		</div>
	);
}
