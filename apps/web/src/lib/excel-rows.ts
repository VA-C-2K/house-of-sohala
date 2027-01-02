import { languages, type Team } from "@sohala/shared";
import { addDays, type Say } from "~/store/dates";
import { freePieces, isRecorded, moneyOf } from "~/store/register";
import { isService } from "~/store/rules";
import type {
	BookingForm,
	LenderData,
	LenderShop,
	ListingForm,
	ShopPackage,
} from "~/store/types";
import { say as translate } from "./i18n";
import {
	methodNames,
	outfitKinds,
	paymentNames,
	sizes,
} from "./lister-options";
import type { Cell, SheetData } from "./spreadsheet";
import { dateFrom, timeFrom } from "./spreadsheet";

export type ImportKind = "items" | "bookings";

export type CheckedRow = {
	number: number;
	title: string;
	text: string;
	problem?: string;
	listing?: ListingForm;
	pack?: ShopPackage;
	booking?: BookingForm;
};

type Column = { name: string; help: string; required?: boolean };

const shopItems: Column[] = [
	{ name: "Item name", help: "White silk sherwani", required: true },
	{ name: "Clothes or jewellery", help: "Clothes", required: true },
	{ name: "Type", help: "Sherwani", required: true },
	{ name: "For", help: "Her, Him or Both" },
	{ name: "Sizes", help: "Only for clothes: 40, 42" },
	{ name: "Pieces", help: "How many of each size: 1" },
	{ name: "Item code", help: "SH-01" },
	{ name: "Rent per day (₹)", help: "3000" },
	{ name: "Deposit (₹)", help: "2000" },
	{ name: "Colour", help: "Ivory" },
];

const artistItems: Column[] = [
	{ name: "Package name", help: "Bridal makeup", required: true },
	{ name: "Price (₹)", help: "6000" },
	{ name: "Details", help: "Hair and draping" },
];

const shopBookings: Column[] = [
	{ name: "Customer name", help: "Vikram J.", required: true },
	{ name: "Phone", help: "10 digits", required: true },
	{ name: "Item name or code", help: "SH-01", required: true },
	{ name: "Size", help: "Only for clothes: 40" },
	{ name: "Goes out", help: "14-02-2027", required: true },
	{ name: "Comes back", help: "16-02-2027", required: true },
	{ name: "Amount (₹)", help: "6000" },
	{ name: "Advance (₹)", help: "2000" },
];

const artistBookings: Column[] = [
	{ name: "Customer name", help: "Vikram J.", required: true },
	{ name: "Phone", help: "10 digits", required: true },
	{ name: "Package name", help: "Bridal makeup", required: true },
	{ name: "Date", help: "14-02-2027", required: true },
	{ name: "Start", help: "07:00" },
	{ name: "End", help: "12:00" },
	{ name: "Place", help: "Lotus Hall" },
	{ name: "Team", help: "Only if you have many teams" },
	{ name: "Amount (₹)", help: "6000" },
	{ name: "Advance (₹)", help: "2000" },
];

export function columnsFor(kind: ImportKind, shop: LenderShop) {
	if (isService(shop.category)) {
		return kind === "items" ? artistItems : artistBookings;
	}
	return kind === "items" ? shopItems : shopBookings;
}

function isSame(name: string, cell: Cell) {
	const wanted = String(cell).trim().toLowerCase();
	return languages.some(
		(lang) => translate(lang, name).toLowerCase() === wanted,
	);
}

export function templateFor(
	kind: ImportKind,
	shop: LenderShop,
	say: Say,
): SheetData[] {
	const columns = columnsFor(kind, shop);
	const help: Cell[][] = [
		[say("Column"), say("Needed"), say("Example")],
		...columns.map(({ name, help, required }) => [
			say(name),
			say(required ? "Yes" : "No"),
			say(help),
		]),
	];
	if (columns === shopItems) {
		const types = [...outfitKinds.clothes, ...outfitKinds.jewellery];
		help.push([], [say("Type"), "", types.map((name) => say(name)).join(", ")]);
		help.push([say("Sizes"), "", sizes.map((name) => say(name)).join(", ")]);
	}
	return [
		{
			name: say(kind === "items" ? "Items" : "Bookings"),
			rows: [columns.map(({ name }) => say(name))],
		},
		{ name: say("Help"), rows: help },
	];
}

function moneyFrom(cell: Cell) {
	const text = String(cell).replace(/[₹,\s]/g, "");
	if (!text) return 0;
	const value = Math.round(Number(text));
	return value >= 0 && value <= 10_000_000 ? value : undefined;
}

function phoneFrom(cell: Cell) {
	const digits = String(cell).replace(/\D/g, "");
	const phone = digits.replace(/^(91|0)(?=\d{10}$)/, "");
	return phone.length === 10 ? phone : "";
}

type RowReader = (name: string) => Cell;
type Checked = Omit<CheckedRow, "number">;

type CheckOptions = {
	kind: ImportKind;
	lender: LenderData & { shop: LenderShop };
	room: number;
	today: string;
	say: Say;
};

export function checkRows(rows: Cell[][], options: CheckOptions) {
	const { kind, lender, say } = options;
	const { shop } = lender;
	const [heading = [], ...body] = rows;
	const columns = columnsFor(kind, shop);
	const places = columns.map(({ name }) =>
		heading.findIndex((cell) => isSame(name, cell)),
	);
	const missing = columns.filter(
		({ required }, index) => required && places[index] === -1,
	);
	if (missing.length > 0) {
		return { missing: missing.map(({ name }) => say(name)), rows: [] };
	}

	const check = isService(shop.category)
		? kind === "items"
			? packageChecker(options)
			: jobChecker(options)
		: kind === "items"
			? itemChecker(options)
			: bookingChecker(options);
	const checked = body.map((cells, index): CheckedRow => {
		const read: RowReader = (name) => {
			const place = places[columns.findIndex((column) => column.name === name)];
			const cell = cells[place] ?? "";
			return typeof cell === "string" ? cell.trim() : cell;
		};
		return { number: index + 2, ...check(read) };
	});
	return { missing: [], rows: checked };
}

function itemChecker({ lender, room, say }: CheckOptions) {
	const codes = new Set(lender.listings.map(({ code }) => code));
	let left = room;

	return (read: RowReader): Checked => {
		const name = String(read("Item name"));
		const category = isSame("Jewellery", read("Clothes or jewellery"))
			? "jewellery"
			: isSame("Clothes", read("Clothes or jewellery"))
				? "clothes"
				: undefined;
		const kind =
			category &&
			outfitKinds[category].find((option) => isSame(option, read("Type")));
		const wanted = String(read("Sizes"))
			.split(/[,/]/)
			.map((size) => size.trim())
			.filter(Boolean);
		const found = wanted.map((size) =>
			sizes.find((option) => isSame(option, size)),
		);
		const pieces = Number(read("Pieces") || 1);
		const code = String(read("Item code"));
		const price = moneyFrom(read("Rent per day (₹)"));
		const deposit = moneyFrom(read("Deposit (₹)"));
		const person = (["Her", "Him", "Both"] as const).find((option) =>
			isSame(option, read("For")),
		);
		const base = {
			title: name,
			text: [read("Type"), read("Sizes")].join(", "),
		};
		const fail = (text: string, values?: Record<string, string | number>) => ({
			...base,
			problem: say(text, values),
		});

		if (!name) return fail("Add the item name.");
		if (name.length > 80) return fail("The name is too long.");
		if (!category) return fail("Write Clothes or Jewellery.");
		if (!kind) return fail("This type is not in the list.");
		if (category === "clothes" && wanted.length === 0) {
			return fail("Add the size.");
		}
		if (category === "clothes" && !found.every(Boolean)) {
			return fail("This size is not in the list.");
		}
		if (!Number.isInteger(pieces) || pieces < 1 || pieces > 20) {
			return fail("Pieces must be from 1 to 20.");
		}
		if (price === undefined || deposit === undefined) {
			return fail("Check the amount.");
		}
		if (code && codes.has(code)) return fail("Another item has this code.");
		if (left <= 0) return fail("Your plan has no room for more items.");
		left--;
		if (code) codes.add(code);

		const chosen = category === "clothes" ? new Set(found) : new Set([""]);
		const ownSizes = [...chosen].map(String);
		return {
			...base,
			listing: {
				name,
				category,
				kind,
				person: person === "Him" ? "him" : person === "Her" ? "her" : "both",
				sizes: category === "clothes" ? ownSizes : [],
				code,
				price,
				deposit,
				worth: 0,
				colour: String(read("Colour")),
				occasions: [],
				photos: [],
				isPrivate: true,
				stock: Object.fromEntries(
					ownSizes.map((size) => [size, { pieces, closed: false, booked: [] }]),
				),
			},
		};
	};
}

function packageChecker({ lender, room, say }: CheckOptions) {
	const names = new Set(lender.shop.packages?.map(({ name }) => name));
	let left = room;

	return (read: RowReader): Checked => {
		const name = String(read("Package name"));
		const price = moneyFrom(read("Price (₹)"));
		const details = String(read("Details"));
		const base = { title: name, text: details };
		const fail = (text: string) => ({ ...base, problem: say(text) });

		if (!name) return fail("Add the package name.");
		if (name.length > 80) return fail("The name is too long.");
		if (names.has(name)) return fail("You already have this package.");
		if (price === undefined) return fail("Check the amount.");
		if (left <= 0) return fail("Your plan has no room for more items.");
		left--;
		names.add(name);
		return { ...base, pack: { name, price, details } };
	};
}

function customerFrom(read: RowReader) {
	const customer = String(read("Customer name"));
	const phone = phoneFrom(read("Phone"));
	const amount = moneyFrom(read("Amount (₹)"));
	const advance = moneyFrom(read("Advance (₹)"));
	const problem = !customer
		? "Add the customer name."
		: !phone
			? "The phone number needs 10 digits."
			: amount === undefined || advance === undefined
				? "Check the amount."
				: undefined;
	return { customer, phone, amount: amount ?? 0, advance, problem };
}

function bookingChecker({ lender, today, say }: CheckOptions) {
	const taken: Record<string, string[]> = {};

	return (read: RowReader): Checked => {
		const { problem, ...person } = customerFrom(read);
		const wanted = read("Item name or code");
		const size = String(read("Size"));
		const out = dateFrom(read("Goes out"));
		const back = dateFrom(read("Comes back"));
		const base = {
			title: person.customer,
			text: [wanted, size].filter(Boolean).join(", "),
		};
		const fail = (text: string) => ({ ...base, problem: say(text) });
		if (problem) return fail(problem);

		const text = String(wanted).toLowerCase();
		const matches = lender.listings.filter(
			({ name, code }) =>
				text && [name, code].some((part) => part?.toLowerCase() === text),
		);
		const [listing] = matches;
		if (!listing) return fail("This item is not in your items.");
		if (matches.length > 1) {
			return fail("Two items have this name. Use the item code.");
		}
		const found = listing.sizes.find((option) => isSame(option, size));
		const only =
			listing.sizes.length < 2 ? (listing.sizes[0] ?? "") : undefined;
		const chosen =
			found ?? (size && listing.sizes.length > 0 ? undefined : only);
		if (chosen === undefined) return fail("Check the size for this item.");
		if (!out || !back) return fail("Write the date like 14-02-2027.");
		if (back < out) return fail("It comes back before it goes out.");
		if (back < today) return fail("This booking is already over.");

		const key = `${listing.id}/${chosen}`;
		const stock = listing.stock[chosen];
		const booked = [...stock.booked, ...(taken[key] ?? [])];
		const withFile = {
			...listing,
			stock: { ...listing.stock, [chosen]: { ...stock, booked } },
		};
		if (freePieces(withFile, chosen, { out, back }) < 1) {
			return fail("No piece is free on these dates.");
		}
		taken[key] ??= [];
		for (let day = out; day <= back; day = addDays(day, 1)) {
			taken[key].push(day);
		}
		const { id, name } = listing;
		const items = [{ name, listingId: id, size: chosen || undefined }];
		return { ...base, booking: { ...person, items, out, back, jobs: [] } };
	};
}

function jobChecker({ lender, today, say }: CheckOptions) {
	const { packages = [], teams } = lender.shop;
	const working = teams.filter(({ active }) => active);

	return (read: RowReader): Checked => {
		const { problem, ...person } = customerFrom(read);
		const wanted = read("Package name");
		const date = dateFrom(read("Date"));
		const start = timeFrom(read("Start"));
		const end = timeFrom(read("End"));
		const team: Team | undefined = read("Team")
			? working.find(({ name }) => isSame(name, read("Team")))
			: working[0];
		const base = { title: person.customer, text: String(wanted) };
		const fail = (text: string) => ({ ...base, problem: say(text) });
		if (problem) return fail(problem);

		const pack = packages.find(({ name }) => isSame(name, wanted));
		if (!pack) return fail("This package is not in your items.");
		if (!date) return fail("Write the date like 14-02-2027.");
		if (date < today) return fail("This booking is already over.");
		if ((read("Start") !== "" && !start) || (read("End") !== "" && !end)) {
			return fail("Write the time like 07:30.");
		}
		if (!start !== !end) return fail("Add both the start and the end time.");
		if (!team) return fail("This team is not in your profile.");
		const place = String(read("Place"));
		const jobs = [{ date, start, end, place, teamId: team.id }];
		const items = [{ name: pack.name }];
		return {
			...base,
			booking: { ...person, items, out: date, back: date, jobs },
		};
	};
}

export function registerSheets(lender: LenderData, say: Say): SheetData[] {
	const { listings, leads, shop } = lender;
	const service = !!shop && isService(shop.category);
	const recorded = leads.filter(isRecorded);
	const items: Cell[][] = service
		? [
				["Package name", "Price (₹)", "Details"].map((name) => say(name)),
				...(shop.packages ?? []).map(({ name, price, details, included }) => [
					name,
					price,
					details ?? included?.map((part) => say(part)).join(", ") ?? "",
				]),
			]
		: [
				[...shopItems.map(({ name }) => say(name)), say("Shown to customers")],
				...listings.map((item) => {
					const counts = Object.values(item.stock).map(({ pieces }) => pieces);
					return [
						item.name,
						say(item.category === "clothes" ? "Clothes" : "Jewellery"),
						say(item.kind ?? ""),
						say({ her: "Her", him: "Him", both: "Both" }[item.person]),
						item.sizes.map((size) => say(size)).join(", "),
						new Set(counts).size > 1 ? counts.join(", ") : (counts[0] ?? 1),
						item.code ?? "",
						item.price,
						item.deposit,
						item.colour,
						say(item.isPrivate ? "No" : "Yes"),
					];
				}),
			];
	const bookings = recorded.flatMap((lead) => {
		const { total, received, balance } = moneyOf(lead);
		const start = [
			lead.ref,
			say(lead.channel === "Shop" ? "Shop" : "App"),
			say(lead.status),
			lead.customer,
			lead.phone ?? "",
		];
		const money = [total, received, balance];
		const none = ["", "", ""];
		return service
			? lead.jobs.map((job, index) => [
					...start,
					lead.items.map(({ name }) => name).join(", "),
					job.date,
					job.start,
					job.end,
					job.place,
					shop.teams.find(({ id }) => id === job.teamId)?.name ?? "",
					...(index === 0 ? money : none),
				])
			: lead.items.map((item, index) => [
					...start,
					item.name,
					item.size ?? "",
					lead.out,
					lead.back,
					item.outOn ?? "",
					item.backOn ?? "",
					...(index === 0 ? money : none),
				]);
	});
	const bookingHeads = [
		...["Ref", "Source", "Status", "Customer name", "Phone"],
		...(service
			? ["Package name", "Date", "Start", "End", "Place", "Team"]
			: [
					"Item name",
					"Size",
					"Goes out",
					"Comes back",
					"Went out",
					"Came back",
				]),
		...["Amount (₹)", "Received (₹)", "Balance (₹)"],
	];
	const payments = recorded.flatMap(({ ref, customer, payments }) =>
		payments.map(({ kind, amount, method, date, addedBy }) => [
			ref,
			customer,
			say(paymentNames[kind]),
			amount,
			say(methodNames[method]),
			date,
			addedBy,
		]),
	);
	const paymentHeads = ["Ref", "Customer name", "What is it for?"];
	paymentHeads.push("Amount (₹)", "Paid by", "Date", "Added by");
	const words = (names: string[]) => names.map((name) => say(name));

	return [
		{ name: say("Items"), rows: items },
		{ name: say("Bookings"), rows: [words(bookingHeads), ...bookings] },
		{ name: say("Payments"), rows: [words(paymentHeads), ...payments] },
	];
}
