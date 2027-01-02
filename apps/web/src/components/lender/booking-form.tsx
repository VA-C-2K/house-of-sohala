import { useState } from "react";
import { useNavigate } from "react-router";
import { DateRangeSheet } from "~/components/common/date-range";
import { Photo } from "~/components/common/photo";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, IconButton } from "~/components/ui/button";
import { SelectField, TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath, rupees } from "~/lib/i18n";
import { setRegisterMonth } from "~/lib/register-month";
import { addDays, dateOf, daysBetween, rangeText } from "~/store/dates";
import { firstTeamId, freePieces, jobIsReady } from "~/store/register";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type {
	BookingForm as Booking,
	BookingItem,
	Lead,
	LenderShop,
} from "~/store/types";
import { JobsFields, newJob } from "./jobs-fields";
import { isPhone } from "./shop-fields";

type BookingFormProps = { lang: Lang; shop: LenderShop; old?: Lead };

export function BookingForm({ lang, shop, old }: BookingFormProps) {
	const { state, say } = useStore();
	const act = useAction();
	const navigate = useNavigate();
	const today = dateOf(state.now);
	const service = isService(shop.category);
	const [customer, setCustomer] = useState(old?.customer ?? "");
	const [phone, setPhone] = useState(old?.phone ?? "");
	const [items, setItems] = useState<BookingItem[]>(old?.items ?? []);
	const [dates, setDates] = useState({
		out: old?.out ?? today,
		back: old?.back ?? today,
	});
	const [jobs, setJobs] = useState(
		old?.jobs ?? [newJob(today, firstTeamId(shop.teams))],
	);
	const [typedAmount, setTypedAmount] = useState(
		old?.amount === undefined ? null : String(old.amount),
	);
	const listings = state.lender?.listings ?? [];
	const listed = items.reduce((sum, { listingId, name }) => {
		const listing = listings.find(({ id }) => id === listingId);
		const pack = shop.packages?.find(
			(item) => !listingId && item.name === name,
		);
		const days = daysBetween(dates.out, dates.back) + 1;
		return sum + (listing ? listing.price * days : (pack?.price ?? 0));
	}, 0);
	const amount = typedAmount ?? (listed > 0 ? String(listed) : "");
	const phoneIsOld = !!old && phone === old.phone;
	const isOut = items.some((item) => !hasPiece(item, dates));
	const ready =
		customer.trim() &&
		(phoneIsOld || isPhone(phone)) &&
		items.length > 0 &&
		(service
			? jobs.every(jobIsReady)
			: !isOut && items.every((item) => !needsSize(item)));

	function needsSize({ listingId, size }: BookingItem) {
		const listing = listings.find(({ id }) => id === listingId);
		return !!listing && listing.sizes.length > 0 && !size;
	}

	function hasPiece(item: BookingItem, range: { out: string; back: string }) {
		const listing = listings.find(({ id }) => id === item.listingId);
		if (!listing || needsSize(item)) return true;
		const { size = "" } = item;
		const wanted = items.filter(
			(other) =>
				other.listingId === item.listingId && (other.size ?? "") === size,
		).length;
		return freePieces(listing, size, range, old) >= wanted;
	}

	async function save() {
		const booking: Booking = {
			ref: old?.ref,
			customer: customer.trim(),
			phone,
			items,
			...dates,
			jobs,
			amount: Number(amount.replace(/\D/g, "")),
		};
		setRegisterMonth(booking.out.slice(0, 7));
		act.runThen({ type: "saveBooking", booking }, () =>
			navigate(localePath(lang, `/lender/calendar?day=${booking.out}`)),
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
			<div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
				<TextField
					label={say("Customer name")}
					required
					value={customer}
					onChange={setCustomer}
				/>
				<TextField
					label={say("Phone")}
					type="tel"
					inputMode="numeric"
					maxLength={10}
					required
					value={phone}
					error={
						phoneIsOld || isPhone(phone) ? undefined : say("Enter 10 digits.")
					}
					onChange={setPhone}
				/>
			</div>
			{service ? (
				<>
					<SelectField
						label={say("Package")}
						value={items[0]?.name ?? ""}
						options={[
							{ value: "", text: say("Choose a package"), disabled: true },
							...(shop.packages ?? []).map(({ name }) => ({
								value: name,
								text: name,
							})),
						]}
						onChange={(name) => setItems([{ name }])}
					/>
					<JobsFields jobs={jobs} bookingRef={old?.ref} onChange={setJobs} />
				</>
			) : (
				<>
					<DatesField
						dates={dates}
						isTaken={(day) =>
							items.some((item) => !hasPiece(item, { out: day, back: day }))
						}
						onChange={setDates}
					/>
					<ItemsField
						items={items}
						isFree={(item) => hasPiece(item, dates)}
						onChange={setItems}
					/>
				</>
			)}
			<TextField
				label={say("Amount (₹)")}
				inputMode="numeric"
				value={amount}
				hint={
					listed > 0 && amount !== String(listed)
						? say("By your prices it is {price}.", { price: rupees(listed) })
						: undefined
				}
				onChange={setTypedAmount}
			/>
			<Actions>
				<Button onClick={() => navigate(-1)}>{say("Cancel")}</Button>
				<Button
					type="submit"
					variant="main"
					disabled={!ready}
					status={act.status}
					busyText={say("Saving…")}
					doneText={say("Saved")}
				>
					{say("Save booking")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</form>
	);
}

type Dates = { out: string; back: string };

type DatesFieldProps = {
	dates: Dates;
	isTaken: (day: string) => boolean;
	onChange: (dates: Dates) => void;
};

function DatesField({ dates, isTaken, onChange }: DatesFieldProps) {
	const { say } = useStore();
	const [open, setOpen] = useState(false);
	const { out, back } = dates;
	return (
		<div className="flex flex-wrap items-center justify-between gap-2">
			<span className="font-bold text-sm">
				{say("Goes out and comes back")}
			</span>
			<Button onClick={() => setOpen(true)}>
				<Icon name="cal" />
				{rangeText(out, daysBetween(out, back) + 1, say)}
			</Button>
			{open && (
				<DateRangeSheet
					title={say("Goes out and comes back")}
					from={out}
					to={back}
					noLimit
					showPast
					canPickTaken
					isTaken={isTaken}
					onSave={(first, days) => {
						onChange({ out: first, back: addDays(first, days - 1) });
						setOpen(false);
					}}
					onClose={() => setOpen(false)}
				/>
			)}
		</div>
	);
}

type ItemsFieldProps = {
	items: BookingItem[];
	isFree: (item: BookingItem) => boolean;
	onChange: (items: BookingItem[]) => void;
};

function ItemsField({ items, isFree, onChange }: ItemsFieldProps) {
	const { state, say } = useStore();
	const listings = state.lender?.listings ?? [];
	return (
		<div className="flex flex-col gap-2">
			<SelectField
				label={say("Items")}
				value=""
				options={[
					{ value: "", text: say("Choose an item"), disabled: true },
					...listings.map(({ id, name, code }) => ({
						value: String(id),
						text: code ? `${name}, ${code}` : name,
					})),
				]}
				onChange={(id) => {
					const listing = listings.find((item) => String(item.id) === id);
					if (!listing) return;
					const { name, sizes } = listing;
					const size = sizes.length === 1 ? sizes[0] : undefined;
					onChange([...items, { name, listingId: listing.id, size }]);
				}}
			/>
			<ul>
				{[...items.entries()].map(([index, item]) => {
					const listing = listings.find(({ id }) => id === item.listingId);
					const sizes = listing?.sizes ?? [];
					return (
						<li
							key={`${item.listingId}-${index}`}
							className="flex flex-wrap items-center gap-2 border-line border-b py-2 text-sm"
						>
							<Photo shape="mini" src={listing?.photos[0]} />
							<span className="min-w-24 flex-1">
								<b className="block">{item.name}</b>
								{!isFree(item) && (
									<span className="text-bad-text">
										{say("No piece is free on these dates.")}
									</span>
								)}
							</span>
							{sizes.length > 1 && (
								<select
									aria-label={say("Size for {name}", { name: item.name })}
									value={item.size ?? ""}
									onChange={(event) =>
										onChange(
											items.map((other) =>
												other === item
													? { ...other, size: event.target.value }
													: other,
											),
										)
									}
									className="field field-sizing-content w-auto"
								>
									<option value="" disabled>
										{say("Size")}
									</option>
									{sizes.map((size) => (
										<option key={size} value={size}>
											{say(size)}
										</option>
									))}
								</select>
							)}
							<IconButton
								label={say("Remove {name}", { name: item.name })}
								onClick={() =>
									onChange(items.filter((other) => other !== item))
								}
							>
								<Icon name="trash" />
							</IconButton>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
