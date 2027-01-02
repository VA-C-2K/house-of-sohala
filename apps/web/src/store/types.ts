import type {
	Job,
	Lang,
	LenderPlan,
	MemberRole,
	Occasion,
	Payment,
	Person,
	Team,
	VendorCategory,
} from "@sohala/shared";
import type { Lender, Listing } from "~/lib/catalog";

export type BookingStatus =
	| "New"
	| "Waiting"
	| "Accepted"
	| "Declined"
	| "Expired"
	| "Booked"
	| "Not booked"
	| "Confirmed"
	| "Date change requested"
	| "Cancellation under review"
	| "Cancelled"
	| "Completed";

export type Channel = "WhatsApp" | "Call" | "Enquiry" | "Shop";
export type Answer = "yes" | "no";

export type BookingItem = {
	id?: number;
	name: string;
	listingId?: number;
	size?: string;
	outOn?: string;
	backOn?: string;
};

export type Review = { stars: number; text: string; isPublic: boolean };

export type Booking = {
	ref: string;
	lenderId: number;
	lenderName: string;
	lenderPhone?: string;
	lenderWhatsapp?: string;
	photo?: string;
	category: VendorCategory;
	items: BookingItem[];
	date: string;
	newDate?: string;
	time?: string;
	newTime?: string;
	days: number;
	out: string;
	back: string;
	channel: Channel;
	status: BookingStatus;
	price: number;
	holdUntil?: number;
	replyBy?: number;
	hold?: "on" | "over";
	question?: "booked" | "cancelled";
	canReview: boolean;
	review?: Review;
	answersDiffer: boolean;
	adminSays?: Answer;
	cancelReason?: string;
};

export type CartLine = {
	lenderId: number;
	lenderName: string;
	name: string;
	price: number;
	category: VendorCategory;
	photo?: string;
	listingId?: number;
};

export type Alert = {
	listingId: number;
	size: string;
	date: string;
	days: number;
};

export type Notice = {
	id: string;
	icon: string;
	title: string;
	text: string;
	values?: Record<string, string | number>;
	date?: string;
	to: string;
	isRead?: boolean;
};

export type Stock = { pieces: number; out: Record<string, number> };

export type ArtistTimes = {
	closedDays: string[];
	busy: { from: string; to: string }[];
};

export type Role = "customer" | "lender" | "admin";

export type AccountData = {
	now: number;
	live?: boolean;
	role: Role | null;
	name: string | null;
	phone: string;
	bookings: Booking[];
	alerts: Alert[];
	notices: Notice[];
	stock: Record<string, Stock>;
	artists: Record<number, ArtistTimes>;
	feedback: Feedback[];
	lender: LenderData | null;
	admin: AdminData | null;
};

export type LeadChoice = {
	listingId: number;
	name: string;
	price: number;
	hasSizes: boolean;
	freeSizes: string[];
	isFree: boolean;
};

export type Lead = {
	ref: string;
	customer: string;
	photo?: string;
	category: VendorCategory;
	items: BookingItem[];
	choices: LeadChoice[];
	date: string;
	newDate?: string;
	time?: string;
	newTime?: string;
	days: number;
	out: string;
	back: string;
	jobs: Job[];
	payments: Payment[];
	deposit: number;
	phone?: string;
	addedBy?: string;
	channel: Channel;
	status: BookingStatus;
	isActive: boolean;
	needsReply: boolean;
	price: number;
	amount?: number;
	holdUntil?: number;
	replyBy?: number;
	hold?: "on" | "over";
	customerSays?: Answer;
	answersDiffer: boolean;
	adminSays?: Answer;
	cancelReason?: string;
	cleaning?: { day: string; marked: boolean; asked: boolean; free: boolean };
};

export type SizeStock = {
	pieces: number;
	closed: boolean;
	booked: string[];
};

export type ShopPackage = {
	name: string;
	details?: string;
	price: number;
	kind?: string;
	where?: string;
	included?: string[];
	note?: string;
};

export type ShopDetails = {
	id: number;
	name: string;
	category: VendorCategory;
	area: string;
	distance?: number;
	people?: Person[];
	photos?: string[];
	years?: number;
	packages?: ShopPackage[];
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

export type ShopItem = {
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
	vendor: ShopDetails;
};

export type LenderListing = ShopItem & {
	off: boolean;
	hasBookings: boolean;
	stock: Record<string, SizeStock>;
};

export type ListingForm = Omit<
	LenderListing,
	"id" | "vendor" | "off" | "hasBookings"
> & { id?: number };

export type BookingForm = {
	ref?: string;
	customer: string;
	phone: string;
	items: BookingItem[];
	out: string;
	back: string;
	jobs: Job[];
	amount: number;
	advance?: number;
};

export type LenderShop = ShopDetails & {
	phone: string;
	whatsapp: string;
	showInstagram: boolean;
	teams: Team[];
	closedDays: string[];
	privatePackages: string[];
	bookedPackages: string[];
};

export type ShopForm = Omit<
	LenderShop,
	"id" | "packages" | "closedDays" | "privatePackages" | "bookedPackages"
>;

export type Bill = {
	id: number;
	lender: string;
	month: string;
	amount: number;
	due: string;
	creditEnds: string;
	state: "due" | "credit" | "hidden" | "paid";
	daysLeft: number;
};

export type MonthResult = {
	month: string;
	views: number;
	contacts: number;
	bookings: number;
	value: number;
};

export type Plan = {
	name: LenderPlan;
	next?: { name: LenderPlan; startsOn: string };
	changeStartsOn: string;
	month: number;
	freeUntil?: string;
	nextBill: string;
	bill?: Bill;
	result?: MonthResult;
};

export type Business = {
	id: number;
	name: string;
	role: MemberRole;
	isCurrent: boolean;
};

export type Member = { email: string; name?: string; role: MemberRole };

export type Measure = {
	name: string;
	title: string;
	values: number[];
	latest?: boolean;
};

export type Idea = { title: string; text: string; button: string; to: string };
export type Counted = { name: string; count: number };

export type LenderNumbers = {
	measures: Measure[];
	liveListings: number;
	offListings: number;
	ideas: Idea[];
	viewed: { name: string; photo?: string; views: number; taps: number }[];
	asked: Counted[];
};

export type Deleted = {
	id: string;
	kind: "item" | "package" | "member" | "payment";
	name: string;
	until: number;
	ref?: string;
};

export type LenderData = {
	status: "new" | "pending" | "approved" | "rejected" | "closed";
	rejectReason?: string;
	role: MemberRole;
	businesses: Business[];
	members?: Member[];
	hidden: boolean;
	isUnpaid: boolean;
	onBasic: boolean;
	shop?: LenderShop;
	listings: LenderListing[];
	leads: Lead[];
	plan?: Plan;
	numbers?: LenderNumbers;
	deleted?: Deleted[];
};

export type Applicant = {
	id: number;
	name: string;
	category: VendorCategory;
	area: string;
	sent: string;
	photos: string[];
	instagram?: string;
	phone?: string;
	items?: { name: string; price: number | null; photos: string[] }[];
};

export type AdminCheck = {
	ref: string;
	lender: string;
	customer: string;
	lenderSays?: Answer;
	customerSays?: Answer;
};

export type AdminCancellation = {
	ref: string;
	lender: string;
	customer: string;
	item: string;
	date: string;
	by: "customer" | "lender";
	reason: string;
	note: string;
	proof?: string;
	customerSays?: Answer;
};

export type Report = {
	id: string;
	about: string;
	reason: string;
	note: string;
	feedbackId?: string;
};

export type Feedback = {
	id: string;
	kind: keyof Liked;
	target: number;
	name: string;
	stars: number;
	text: string;
	photos: string[];
	booked: boolean;
	date: string;
	mine: boolean;
};

export type AdminData = {
	measures: Measure[];
	searches: Counted[];
	steps: Counted[];
	targets: { name: string; count: number; target: number }[];
	applicants: Applicant[];
	checks: AdminCheck[];
	cancellations: AdminCancellation[];
	reports: Report[];
	bills: Bill[];
};

export type SavedData = {
	date: string;
	time: string;
	days: number;
	distance: number;
	distances?: Record<number, number>;
	sizes: Record<number, string>;
	cart: CartLine[];
	liked: Liked;
	readNotices: string[];
};

export type Liked = { listings: number[]; shops: number[] };

export type StoreState = AccountData &
	SavedData & {
		listings: Listing[];
		lenders: Lender[];
		offline: boolean;
	};

export type SentLine = { name: string; listingId?: number; size?: string };

export type LeadChange =
	| "accept"
	| "decline"
	| "release"
	| "notBooked"
	| "acceptDate"
	| "declineDate"
	| "keepCleaningDay"
	| "skipCleaningDay";

export type Action =
	| { type: "signIn"; name: string }
	| { type: "restore"; id: string }
	| { type: "signOut" }
	| { type: "phone"; phone: string }
	| { type: "locate"; latitude: number; longitude: number }
	| {
			type: "contact";
			channel: Channel;
			date: string;
			time: string;
			days: number;
			lenders: { lenderId: number; lines: SentLine[] }[];
	  }
	| ({ type: "alert" } & Alert)
	| ({ type: "alertOff" } & Alert)
	| { type: "answer"; ref: string; answer: Answer }
	| { type: "review"; ref: string; stars: number; text: string }
	| {
			type: "feedback";
			kind: keyof Liked;
			target: number;
			stars: number;
			text: string;
			photos: string[];
	  }
	| { type: "reportFeedback"; id: string }
	| { type: "removeFeedback"; id: string }
	| { type: "dismissReport"; id: string }
	| { type: "moveDate"; ref: string; date: string; time?: string }
	| { type: "cancelEnquiry"; ref: string }
	| {
			type: "cancelBooking";
			ref: string;
			reason: string;
			note: string;
			proof: string;
	  }
	| { type: "report"; about: string; reason: string; note: string }
	| {
			type: "ask";
			question: string;
			person: Person;
			lang: Lang;
			area: Role;
	  }
	| { type: "vote"; code: string; lookId: string }
	| { type: "undo" }
	| { type: "lead"; ref: string; change: LeadChange; jobs?: Job[] }
	| {
			type: "booked";
			ref: string;
			items: BookingItem[];
			amount: number;
			out: string;
			back: string;
			jobs: Job[];
	  }
	| { type: "saveJobs"; ref: string; jobs: Job[] }
	| { type: "readNotices" }
	| { type: "move"; ref: string; items: number[]; to: "out" | "back" }
	| { type: "saveBooking"; booking: BookingForm }
	| { type: "cancelShopBooking"; ref: string }
	| { type: "closeDay"; date: string; closed: boolean }
	| { type: "showListing"; id: number; shown: boolean }
	| { type: "showPackage"; name: string; shown: boolean }
	| { type: "changePlan"; plan: LenderPlan }
	| { type: "switchBusiness"; id: number }
	| { type: "addMember"; email: string }
	| { type: "removeMember"; email: string }
	| {
			type: "addPayment";
			ref: string;
			payment: Omit<Payment, "addedBy" | "id">;
	  }
	| { type: "removePayment"; ref: string; id: number }
	| {
			type: "import";
			listings: ListingForm[];
			packages: ShopPackage[];
			bookings: BookingForm[];
			numbers: number[];
	  }
	| { type: "toggleListing"; id: number; off: boolean }
	| { type: "saveListing"; listing: ListingForm }
	| { type: "deleteListing"; id: number }
	| {
			type: "savePackage";
			oldName?: string;
			item: ShopPackage;
			photos: string[];
			isPrivate: boolean;
	  }
	| { type: "deletePackage"; name: string }
	| { type: "saveShop"; shop: ShopForm }
	| { type: "register"; shop: ShopForm }
	| { type: "checkApplicant"; id: number; approve: boolean; reason?: string }
	| { type: "checkAnswer"; ref: string; booked: boolean }
	| { type: "checkCancellation"; ref: string; approve: boolean }
	| { type: "markPaid"; id: number };

export type ReetReply = {
	text: string;
	lines?: CartLine[];
	rows?: { icon: string; title: string; text: string }[];
	draft?: string;
	link?: { to: string; text: string };
	resting?: boolean;
};

export type ActionResult = {
	account?: AccountData;
	sent?: string[];
	notSent?: string[];
	refused?: string;
	warnings?: string[];
	reply?: ReetReply;
	distances?: Record<number, number>;
};
