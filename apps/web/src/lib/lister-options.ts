import type { LenderKind, PaymentKind, PaymentMethod } from "@sohala/shared";

export const kindNames: Record<LenderKind, string> = {
	shop: "Rental shop",
	makeup: "Makeup artist",
	feta: "Feta artist",
};

export const sizes = [
	"S",
	"M",
	"L",
	"XL",
	"XXL",
	"38",
	"40",
	"42",
	"44",
	"46",
	"Free size",
];

export const outfitKinds = {
	clothes: [
		"Sherwani",
		"Achkan",
		"Jodhpuri",
		"Indo-western",
		"Lehenga",
		"Ghagra choli",
		"Sharara or gharara",
		"Kurta pajama",
		"Tuxedo or suit",
		"Bridal gown",
	],
	jewellery: [
		"Necklace set",
		"Choker",
		"Long haar",
		"Groom mala",
		"Earrings",
		"Maang tikka",
		"Bangles",
	],
};

export const jewelleryParts = [
	"Necklace",
	"Earrings",
	"Maang tikka",
	"Nath",
	"Bangles",
	"Ring",
];

export const packageOptions = {
	feta: {
		kindLabel: "Style",
		kinds: [
			"Kolhapuri feta",
			"Puneri pagdi",
			"Rajasthani safa",
			"Punjabi pagdi",
			"Talwar or katyar",
			"Any style",
		],
		places: ["At the venue", "At my place", "Both"],
		included: [
			"Cloth",
			"Kalgi or brooch",
			"Talwar",
			"Katyar",
			"Matching colours",
			"Help on the day",
		],
		photoHint: "One front view, one side view, one group photo.",
	},
	makeup: {
		kindLabel: "For",
		kinds: ["Bride", "Groom", "Family and guests"],
		places: ["Studio and venue", "Studio only", "Venue only"],
		included: [
			"Hair styling",
			"Draping",
			"Lashes",
			"Trial session",
			"Touch-up kit",
		],
		photoHint: "One full look, one close-up, one before and after.",
	},
};

export const artistStyles = {
	feta: ["Kolhapuri", "Puneri", "Rajasthani", "Punjabi", "Talwar"],
	makeup: ["Bridal", "HD", "Engagement", "Party", "Airbrush"],
};

export const paymentNames: Record<PaymentKind, string> = {
	advance: "Advance",
	rent: "Rent or fee",
	deposit: "Deposit",
	deposit_returned: "Deposit returned",
};

export const methodNames: Record<PaymentMethod, string> = {
	cash: "Cash",
	upi: "UPI",
	card: "Card",
	bank: "Bank",
	other: "Other",
};
