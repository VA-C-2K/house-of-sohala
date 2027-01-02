import type { z } from "zod";
import type {
	leadChannels,
	leadStatuses,
	paymentKinds,
	paymentMethods,
} from "../constants/booking";
import type { ErrorCode } from "../constants/errors";
import type { languages } from "../constants/languages";
import type {
	lenderKinds,
	lenderPlans,
	lenderStatuses,
	memberRoles,
} from "../constants/lender";
import type { occasions } from "../constants/listing";
import type { vendorCategories } from "../constants/vendor";
import type {
	bookingSchema,
	contactSchema,
	enquirySchema,
	leadActionSchema,
	paymentSchema,
	shopBookingSchema,
} from "../schemas/lead";
import type { lenderCreateSchema, lenderUpdateSchema } from "../schemas/lender";
import type { listingSchema } from "../schemas/listing";
import type { likeSchema } from "../schemas/social";
import type { profileUpdateSchema, tokenClaimsSchema } from "../schemas/user";

export type Lang = (typeof languages)[number];
export type VendorCategory = (typeof vendorCategories)[number];
export type Occasion = (typeof occasions)[number];
export type Person = "her" | "him";
export type LenderStatus = (typeof lenderStatuses)[number];
export type TokenClaims = z.infer<typeof tokenClaimsSchema>;
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
export type LenderKind = (typeof lenderKinds)[number];
export type LenderPlan = (typeof lenderPlans)[number];
export type MemberRole = (typeof memberRoles)[number];
export type LeadChannel = (typeof leadChannels)[number];
export type LeadStatus = (typeof leadStatuses)[number];
export type PaymentKind = (typeof paymentKinds)[number];
export type PaymentMethod = (typeof paymentMethods)[number];

export type Team = { id: number; name: string; active: boolean };

export type Job = {
	id?: number;
	date: string;
	start: string;
	end: string;
	place: string;
	teamId: number;
};

export type Payment = {
	id: number;
	kind: PaymentKind;
	amount: number;
	method: PaymentMethod;
	date: string;
	note?: string;
	addedBy: string;
};

export type VendorSummary = {
	id: number;
	name: string;
	category: VendorCategory;
	area: string;
	distance?: number;
	people?: Person[];
	photos?: string[];
	years?: number;
	packages?: ServicePackage[];
	hidden?: boolean;
};

export type VendorDetails = VendorSummary & {
	about?: string;
	address?: string;
	hours?: string;
	approvedOn?: string;
	mapsLink?: string;
	instagram?: string;
	instagramPhotos?: string[];
	styles?: string[];
	team?: number;
	travelKm?: number;
	rating?: { stars: number; count: number };
	review?: { name: string; text: string };
};

export type ServicePackage = {
	name: string;
	details?: string;
	price: number;
	kind?: string;
	where?: string;
	included?: string[];
	note?: string;
};

export type Listing = {
	id: number;
	name: string;
	category: "clothes" | "jewellery";
	person: Person | "both";
	kind?: string;
	price: number;
	worth: number;
	colour: string;
	occasions: Occasion[];
	sizes: string[];
	parts?: string[];
	code?: string;
	isPrivate?: boolean;
	deposit: number;
	note?: string;
	photos: string[];
	vendor: VendorSummary;
};

export type MyLender = {
	id: number;
	name: string;
	kind: LenderKind;
	status: LenderStatus;
	role: MemberRole;
};

export type Me = {
	id: string;
	email: string;
	name: string;
	phone: string | null;
	isAdmin: boolean;
	lenders: MyLender[];
	cart: CartItem[];
};

export type ApiError = { code: ErrorCode; message: string };

export type LenderCreate = z.infer<typeof lenderCreateSchema>;
export type LenderUpdate = z.infer<typeof lenderUpdateSchema>;
export type ListingInput = z.infer<typeof listingSchema>;

export type Business = {
	id: number;
	kind: LenderKind;
	name: string;
	area: string;
	address: string;
	phone: string;
	whatsapp: string;
	lat: number | null;
	lng: number | null;
	coverPhotoKey: string | null;
	styles: string[];
	teams: Team[];
	profile: NonNullable<LenderUpdate["profile"]>;
	status: LenderStatus;
	approvedAt: string | null;
	rejectReason: string | null;
	createdAt: string;
};

export type BusinessDetails = Business & {
	plan: LenderPlan;
	locked: boolean;
};

export type BusinessListing = ListingInput & { id: number };

export type PublicListing = Pick<
	BusinessListing,
	| "id"
	| "name"
	| "category"
	| "person"
	| "type"
	| "colour"
	| "price"
	| "worth"
	| "deposit"
	| "note"
	| "venue"
	| "included"
	| "occasions"
	| "photos"
> & { lenderId: number; sizes: string[]; isDemo: boolean };

export type PublicLender = Pick<
	Business,
	| "id"
	| "kind"
	| "name"
	| "area"
	| "address"
	| "lat"
	| "lng"
	| "coverPhotoKey"
	| "styles"
	| "approvedAt"
> & {
	profile: Omit<Business["profile"], "showInstagram">;
	categories: VendorCategory[];
	people: Person[];
	isDemo: boolean;
};

export type PublicLenderPage = PublicLender & {
	listings: PublicListing[];
	reviews: PublicReview[];
	feedback: PublicFeedback[];
	rating: Rating;
};

export type PublicListingPage = PublicListing & {
	feedback: PublicFeedback[];
	rating: Rating;
};

export type Rating = { stars: number; count: number };

export type PublicFeedback = {
	id: number;
	listingId: number | null;
	itemName: string | null;
	name: string;
	rating: number;
	comment: string | null;
	photos: string[];
	booked: boolean;
	date: string;
};

export type AdminFeedback = PublicFeedback & {
	reports: number;
	lender: { id: number; name: string };
};

export type Like = z.infer<typeof likeSchema>;

export type Likes = {
	listings: {
		id: number;
		lenderId: number;
		name: string;
		category: VendorCategory;
		photo: string | null;
		price: number | null;
	}[];
	businesses: {
		id: number;
		kind: LenderKind;
		name: string;
		photo: string | null;
		price: number | null;
	}[];
};

export type ListingAvailability = {
	listingId: number;
	sizes: { size: string; left: number; pieces: number }[];
};

export type ArtistAvailability = { busy: boolean };

export type ContactInput = z.input<typeof contactSchema>;
export type EnquiryInput = z.input<typeof enquirySchema>;
export type LeadActionInput = z.input<typeof leadActionSchema>;
export type BookingInput = z.input<typeof bookingSchema>;
export type ShopBookingInput = z.input<typeof shopBookingSchema>;

export type ContactResult = {
	ref: string;
	phone: string;
	whatsapp: string;
	held: boolean;
	holdUntil: string | null;
};

export type EnquiryResult = {
	sent: { ref: string; lenderId: number; listingIds: number[] }[];
	skipped: {
		listingId: number;
		size?: string;
		reason: "unavailable" | "full" | "busy" | "already_sent" | "hold_limit";
	}[];
};

export type LeadLine = {
	id: number;
	listingId: number;
	name: string;
	size: string | null;
	price: number | null;
	holdUntil: string | null;
	wentOutAt: string | null;
	cameBackAt: string | null;
	category: VendorCategory;
	photo: string | null;
};

export type LeadView = {
	id: number;
	ref: string;
	channel: LeadChannel;
	status: LeadStatus;
	date: string;
	time: string | null;
	days: number;
	listedTotal: number | null;
	amount: number | null;
	replyBy: string | null;
	createdAt: string;
	items: LeadLine[];
	request: LeadRequest | null;
};

export type LeadRequest = {
	type: "date_change" | "cancel";
	by: "customer" | "lender";
	status: "pending" | "approved" | "declined" | "expired";
	reason: string | null;
	note: string | null;
	newDate: string | null;
	newTime: string | null;
	replyBy: string | null;
	customerConfirms: boolean | null;
};

export type Review = { rating: number; comment: string | null };

export type PublicReview = Review & { name: string; date: string };

export type CustomerLead = LeadView & {
	lender: {
		id: number;
		kind: LenderKind;
		name: string;
		phone: string;
		whatsapp: string;
	};
	answer: boolean | null;
	adminSays: boolean | null;
	answersDiffer: boolean;
	review: Review | null;
	isReviewPublic: boolean;
};

export type LenderLead = LeadView & {
	customerName: string | null;
	customerPhone: string | null;
	outOn: string | null;
	backOn: string | null;
	jobs: Job[];
	addedBy: string | null;
	lenderSays: boolean | null;
	customerSays: boolean | null;
	adminSays: boolean | null;
	review: Review | null;
	cleaningMarked: boolean | null;
	payments: Payment[];
	balance: number | null;
};

export type LeadResult = LenderLead & { warnings: string[] };

export type PaymentInput = z.input<typeof paymentSchema>;

export type MonthResult = {
	month: string;
	views: number;
	contacts: number;
	bookings: number;
	value: number;
};

export type AskResult = {
	filters: {
		category: PublicListing["category"] | null;
		person: "her" | "him" | null;
		occasion: string | null;
		type: string | null;
		colour: string | null;
		maxPrice: number | null;
	} | null;
	listings: PublicListing[];
};

export type ImportResult = {
	saved: boolean;
	good: number;
	problems: (ApiError & { row: number })[];
};

export type FeeBill = {
	id: number;
	month: string;
	amount: number;
	dueOn: string;
	paidAt: string | null;
};

export type PlanInfo = {
	plan: LenderPlan;
	nextPlan: LenderPlan | null;
	startsOn: string | null;
	price: number;
	free: {
		from: string;
		atLeastUntil: string;
		atMostUntil: string;
		leads: number;
		bookings: number;
	} | null;
	locked: boolean;
	fees: FeeBill[];
};

export type Member = {
	id: number;
	email: string;
	role: MemberRole;
	name: string | null;
};

export type Register = { bookings: LenderLead[]; closedDays: string[] };

export type CartItem = { listingId: number; size?: string };

export type CancelCase = {
	requestId: number;
	by: "customer" | "lender";
	reason: string | null;
	note: string | null;
	hasProof: boolean;
	lender: { id: number; name: string; phone: string };
	lead: LenderLead;
};

export type DisputeCase = {
	customerSays: boolean | null;
	lenderSays: boolean | null;
	review: Review | null;
	lender: { id: number; name: string; phone: string };
	lead: LenderLead;
};
