import {
	type AdminFeedback,
	type Member as ApiMember,
	activeBookingStatuses,
	answerableStatuses,
	type BusinessDetails as BusinessInfo,
	type BusinessListing,
	billDays,
	type CancelCase,
	type CustomerLead,
	type DisputeCase,
	freePeriod,
	type ImportResult,
	type LeadChannel,
	type LeadLine,
	type LeadStatus,
	type LeadView,
	type LenderKind,
	type LenderLead,
	type Me,
	type MonthResult,
	type PlanInfo,
	type Register,
	type ShopBookingInput,
	type VendorCategory,
} from "@sohala/shared";
import type { AppLoadContext } from "react-router";
import { addDays, dateOf, daysBetween } from "~/store/dates";
import { freePieces } from "~/store/register";
import { isService, kindOf } from "~/store/rules";
import type { StoreStart } from "~/store/store";
import type {
	AccountData,
	Action,
	ActionResult,
	AdminData,
	Answer,
	Bill,
	Booking,
	BookingForm,
	BookingItem,
	BookingStatus,
	Channel,
	Lead,
	LenderData,
	LenderListing,
	LenderShop,
	ListingForm,
	Plan,
	ShopDetails,
	ShopForm,
	ShopPackage,
} from "~/store/types";
import { callApi, getMe } from "./api.server";
import { photoPath } from "./catalog";
import { noticeTitles } from "./notice-titles";
import { plainProblem } from "./plain-problem";

const statusNames: Record<LeadStatus, BookingStatus> = {
	new: "New",
	waiting: "Waiting",
	accepted: "Accepted",
	declined: "Declined",
	expired: "Expired",
	booked: "Confirmed",
	date_change_requested: "Date change requested",
	cancel_review: "Cancellation under review",
	completed: "Completed",
	not_booked: "Not booked",
	cancelled: "Cancelled",
};

const channelNames: Record<LeadChannel, Channel> = {
	whatsapp: "WhatsApp",
	call: "Call",
	enquiry: "Enquiry",
	shop: "Shop",
};

const leadActions = {
	accept: "accept",
	decline: "decline",
	release: "release",
	notBooked: "not_booked",
} as const;

const notReady = "This is not available yet.";

const places: Record<string, "venue" | "studio" | "both"> = {
	"At the venue": "venue",
	"At my place": "studio",
	Both: "both",
	"Studio and venue": "both",
	"Studio only": "studio",
	"Venue only": "venue",
};

function placeName(kind: LenderKind, venue: string | null) {
	const names = Object.keys(places).filter((name) => places[name] === venue);
	return kind === "feta" ? names[0] : names.at(-1);
}
const yearInSeconds = 365 * 24 * 60 * 60;

type Raw = {
	me: Me;
	lenderId?: number;
	business?: BusinessInfo;
	listings: BusinessListing[];
	leads: LenderLead[];
	closedDays: string[];
	myLeads: CustomerLead[];
	applicants: BusinessInfo[];
	cancellations: CancelCase[];
	disputes: DisputeCase[];
	reported: AdminFeedback[];
	applicantItems: BusinessListing[][];
	fees: AdminFee[];
	members?: ApiMember[];
	planInfo?: PlanInfo;
	result?: MonthResult;
	staffBlocked?: boolean;
	notifications?: ApiNotification[];
};

type ApiNotification = {
	id: number;
	type: string;
	body: string;
	link: string | null;
	isRead: boolean;
	createdAt: string;
};

const bookingTail = /:\s*([^,\s]+),\s*(\d{4}-\d{2}-\d{2})$/;

type NoticeDetail = {
	text: string;
	values?: Record<string, string | number>;
	date?: string;
	raw?: boolean;
};

function noticeDetail(type: string, body: string): NoticeDetail {
	if (type === "lender_approved") return { text: "" };
	if (type === "lender_rejected") {
		const reason = body.match(/was not approved:\s*(.+)$/s)?.[1];
		return reason ? { text: reason, raw: true } : { text: body, raw: true };
	}
	if (type === "piece_free") {
		const found = body.match(/^(.+) is free now for (\d{4}-\d{2}-\d{2})$/s);
		return found
			? { text: "{name}", values: { name: found[1] }, date: found[2] }
			: { text: body, raw: true };
	}
	if (type === "fee_due") {
		const found = body.match(
			/fee of ₹\s*([\d,.]+) is due on (\d{4}-\d{2}-\d{2})/,
		);
		return found
			? { text: "₹{amount}", values: { amount: found[1] }, date: found[2] }
			: { text: body, raw: true };
	}
	const found = body.match(bookingTail);
	return found
		? { text: "{ref}", values: { ref: found[1] }, date: found[2] }
		: { text: body, raw: true };
}

function noticeLink(type: string, link: string | null) {
	const [kind, target] = (link ?? "").split("/");
	if (kind === "lead") return { icon: "cal", to: `/open/${target}` };
	if (kind === "listing") return { icon: "heart", to: `/outfits/${target}` };
	if (kind === "plan") return { icon: "cal", to: "/lender/plan" };
	if (type === "lender_approved" || type === "lender_rejected") {
		return { icon: "bell", to: "/lender" };
	}
	return { icon: "bell", to: "/" };
}

function toNotice(item: ApiNotification) {
	const known = noticeTitles[item.type];
	const [kind] = (item.link ?? "").split("/");
	const fallback =
		kind === "lead"
			? "Booking update"
			: kind === "listing"
				? "Outfit update"
				: kind === "plan"
					? "Plan update"
					: "New notification";
	return {
		...noticeLink(item.type, item.link),
		title: known ?? fallback,
		id: `n${item.id}`,
		date: dateOf(Date.parse(item.createdAt)),
		...(known
			? noticeDetail(item.type, item.body)
			: { text: item.body, raw: true }),
		isRead: item.isRead,
	};
}

type AdminFee = PlanInfo["fees"][number] & {
	lender: { id: number; name: string; phone: string };
};

class ApiRefused extends Error {}

class ApiFailed extends Error {
	constructor(
		path: string,
		readonly status: number,
		readonly code?: string,
	) {
		super(`API ${path}: ${status}`);
	}
}

async function read<Data>(context: AppLoadContext, path: string) {
	const response = await callApi(context, path);
	if (!response.ok) {
		const data = await response.json<{ code?: string }>().catch(() => ({}));
		throw new ApiFailed(
			path,
			response.status,
			(data as { code?: string }).code,
		);
	}
	return response.json<Data>();
}

async function write(
	context: AppLoadContext,
	method: string,
	path: string,
	body?: unknown,
) {
	const isForm = body instanceof FormData;
	const response = await callApi(context, path, {
		method,
		headers: isForm ? {} : { "Content-Type": "application/json" },
		body: isForm
			? body
			: method === "DELETE" && body === undefined
				? null
				: JSON.stringify(body ?? {}),
	});
	if (response.status === 429) throw new ApiFailed(path, 429);
	const text = await response.text();
	const data: { message?: string; warnings?: string[] } = text
		? JSON.parse(text)
		: {};
	if (!response.ok) throw new ApiRefused(data.message ?? "This did not save.");
	return data.warnings ?? [];
}

function chosenLender(request: Request, me: Me) {
	const cookie = request.headers.get("Cookie") ?? "";
	const id = Number(cookie.match(/(?:^|;\s*)business=(\d+)/)?.[1]);
	return (me.lenders.find((lender) => lender.id === id) ?? me.lenders[0])?.id;
}

function mergeBookings(leads: LenderLead[], bookings: LenderLead[]) {
	const byId = new Map(leads.map((lead) => [lead.id, lead]));
	for (const booking of bookings) {
		byId.set(booking.id, { ...byId.get(booking.id), ...booking });
	}
	return [...byId.values()];
}

async function loadRaw(
	context: AppLoadContext,
	request: Request,
	me: Me,
): Promise<Raw> {
	const lenderId = chosenLender(request, me);
	const today = dateOf(Date.now());
	const base = `/business/${lenderId}`;
	const asked = (request.headers.get("Cookie") ?? "").match(
		/(?:^|;\s*)register=(\d{4}-\d{2})/,
	)?.[1];
	const farMonth =
		asked &&
		(`${asked}-31` > addDays(today, 89) || `${asked}-01` < addDays(today, -90))
			? asked
			: undefined;
	let loaded: [
		BusinessInfo | undefined,
		BusinessListing[],
		LenderLead[],
		Register | undefined,
		Register | undefined,
		CustomerLead[],
		Register | undefined,
	];
	try {
		loaded = await Promise.all([
			lenderId ? read<BusinessInfo>(context, base) : undefined,
			lenderId ? read<BusinessListing[]>(context, `${base}/listings`) : [],
			lenderId ? read<LenderLead[]>(context, `${base}/leads`) : [],
			lenderId
				? read<Register>(
						context,
						`${base}/register?from=${today}&to=${addDays(today, 89)}`,
					)
				: undefined,
			lenderId
				? read<Register>(
						context,
						`${base}/register?from=${addDays(today, -90)}&to=${addDays(today, -1)}`,
					)
				: undefined,
			read<CustomerLead[]>(context, "/leads"),
			lenderId && farMonth
				? read<Register>(
						context,
						`${base}/register?from=${farMonth}-01&to=${addDays(`${addDays(`${farMonth}-01`, 32).slice(0, 7)}-01`, -1)}`,
					)
				: undefined,
		]);
	} catch (error) {
		if (!(error instanceof ApiFailed) || error.code !== "plan_no_staff") {
			throw error;
		}
		return {
			me,
			lenderId,
			listings: [],
			leads: [],
			closedDays: [],
			myLeads: await read<CustomerLead[]>(context, "/leads"),
			applicants: [],
			cancellations: [],
			disputes: [],
			reported: [],
			applicantItems: [],
			fees: [],
			staffBlocked: true,
		};
	}
	const [business, listings, appLeads, register, earlier, myLeads, far] =
		loaded;
	const inbox = await read<{ notifications: ApiNotification[] }>(
		context,
		"/me/notifications",
	).catch(() => ({ notifications: [] }));
	const leads = mergeBookings(appLeads, [
		...(earlier?.bookings ?? []),
		...(register?.bookings ?? []),
		...(far?.bookings ?? []),
	]);
	const isOwner = me.lenders.some(
		({ id, role }) => id === lenderId && role === "owner",
	);
	const [members, planInfo, result] = isOwner
		? await Promise.all([
				read<ApiMember[]>(context, `${base}/members`),
				read<PlanInfo>(context, `${base}/plan`),
				read<MonthResult>(context, `${base}/results`).catch(() => undefined),
			])
		: [undefined, undefined, undefined];
	const [applicants, cancellations, disputes, reported, fees] = me.isAdmin
		? await Promise.all([
				read<BusinessInfo[]>(context, "/admin/lenders"),
				read<CancelCase[]>(context, "/admin/cancellations"),
				read<DisputeCase[]>(context, "/admin/disputes"),
				read<AdminFeedback[]>(context, "/admin/feedback"),
				read<AdminFee[]>(context, "/admin/fees"),
			])
		: [[], [], [], [], []];
	const applicantItems = await Promise.all(
		applicants.map(({ id }) =>
			read<BusinessListing[]>(context, `/admin/lenders/${id}/listings`),
		),
	);
	return {
		me,
		lenderId,
		business,
		listings,
		leads,
		closedDays: [
			...(earlier?.closedDays ?? []),
			...(register?.closedDays ?? []),
			...(far?.closedDays ?? []),
		],
		myLeads,
		applicants,
		cancellations,
		disputes,
		reported,
		applicantItems,
		fees,
		members,
		planInfo,
		result,
		notifications: inbox.notifications,
	};
}

function dayOf(time: string | null) {
	return time ? dateOf(Date.parse(time)) : undefined;
}

function answerOf(value: boolean | null | undefined): Answer | undefined {
	if (value === null || value === undefined) return undefined;
	return value ? "yes" : "no";
}

function categoryOfKind(kind: LenderKind): VendorCategory {
	return kind === "shop" ? "clothes" : kind;
}

function lastDay({ date, days }: { date: string; days: number }) {
	return addDays(date, days - 1);
}

function holdOf(items: LeadLine[], now: number) {
	const until = Math.max(
		0,
		...items.map(({ holdUntil }) => (holdUntil ? Date.parse(holdUntil) : 0)),
	);
	return {
		holdUntil: until || undefined,
		hold: until > now ? ("on" as const) : undefined,
	};
}

function replyOf(lead: LeadView) {
	const { request } = lead;
	const at =
		request?.status === "pending" && request.replyBy
			? request.replyBy
			: lead.replyBy;
	return at ? Date.parse(at) : undefined;
}

function toItem({
	id,
	name,
	listingId,
	size,
	wentOutAt,
	cameBackAt,
}: LeadLine) {
	return {
		id,
		name,
		listingId,
		size: size ?? undefined,
		outOn: dayOf(wentOutAt),
		backOn: dayOf(cameBackAt),
	};
}

function isActive(status: LeadStatus) {
	return (
		status === "accepted" ||
		(activeBookingStatuses as readonly string[]).includes(status)
	);
}

function toLead(lead: LenderLead, kind: LenderKind, now: number): Lead {
	const [firstLine] = lead.items;
	const request = lead.request?.status === "pending" ? lead.request : null;
	const back = lead.backOn ?? lastDay(lead);
	const needsReply =
		lead.status === "new" ||
		lead.status === "waiting" ||
		(lead.status === "date_change_requested" && request?.by === "customer");
	return {
		ref: lead.ref,
		customer: lead.customerName ?? "",
		phone: lead.customerPhone ?? undefined,
		photo: firstLine?.photo ? photoPath(firstLine.photo) : undefined,
		category: firstLine?.category ?? categoryOfKind(kind),
		items: lead.items.map(toItem),
		choices: [],
		date: lead.date,
		newDate: request?.newDate ?? undefined,
		newTime: request?.newTime ?? undefined,
		time: lead.time ?? undefined,
		days: lead.days,
		out: lead.outOn ?? lead.date,
		back,
		jobs: lead.jobs,
		payments: lead.payments,
		deposit: 0,
		addedBy: lead.addedBy ?? undefined,
		channel: channelNames[lead.channel],
		status: statusNames[lead.status],
		isActive: isActive(lead.status),
		needsReply,
		price: lead.listedTotal ?? lead.amount ?? 0,
		amount: lead.amount ?? undefined,
		...holdOf(lead.items, now),
		replyBy: replyOf(lead),
		customerSays: answerOf(lead.customerSays),
		adminSays: answerOf(lead.adminSays),
		answersDiffer:
			lead.customerSays !== null &&
			lead.lenderSays !== null &&
			lead.customerSays !== lead.lenderSays,
		cancelReason:
			lead.request?.type === "cancel"
				? (lead.request.reason ?? undefined)
				: undefined,
		cleaning:
			kind === "shop" && lead.status === "booked"
				? {
						day: addDays(back, 1),
						marked: lead.cleaningMarked === true,
						asked: lead.cleaningMarked !== null,
						free: true,
					}
				: undefined,
	};
}

function bookedDays(leads: Lead[], id: number, size: string, today: string) {
	return leads
		.filter(({ isActive }) => isActive)
		.flatMap((lead) =>
			lead.items
				.filter(
					(item) =>
						item.listingId === id && (item.size ?? "") === size && !item.backOn,
				)
				.flatMap(() => {
					const days = [];
					const last = lead.back < today ? today : lead.back;
					for (let day = lead.out; day <= last; day = addDays(day, 1)) {
						days.push(day);
					}
					return days;
				}),
		);
}

function toShop(raw: Raw, business: BusinessInfo): LenderShop {
	const { profile } = business;
	const services = raw.listings.filter(
		({ category }) => category === "feta" || category === "makeup",
	);
	const details: ShopDetails = {
		id: business.id,
		name: business.name,
		category: categoryOfKind(business.kind),
		area: business.area,
		photos: [
			...(profile.photos ?? []),
			...(business.coverPhotoKey ? [business.coverPhotoKey] : []),
		].map(photoPath),
		years: profile.years ?? undefined,
		packages: services.map(({ name, price, type, venue, included, note }) => ({
			name,
			price: price ?? 0,
			kind: type ?? undefined,
			where: placeName(business.kind, venue),
			included,
			note: note ?? undefined,
		})),
		about: profile.about,
		address: business.address,
		hours: profile.hours,
		approvedOn: dayOf(business.approvedAt),
		mapsLink: profile.mapsLink,
		instagram: profile.instagram,
		styles: business.styles,
		team: profile.team ?? undefined,
		travelKm: profile.travelKm ?? undefined,
	};
	return {
		...details,
		phone: business.phone,
		whatsapp: business.whatsapp,
		showInstagram: profile.showInstagram ?? false,
		teams: business.teams,
		closedDays: raw.closedDays,
		privatePackages: services
			.filter(({ isPrivate }) => isPrivate)
			.map(({ name }) => name),
		bookedPackages: [],
	};
}

function toListings(
	raw: Raw,
	shop: LenderShop,
	leads: Lead[],
	now: number,
): LenderListing[] {
	return raw.listings.flatMap((item) => {
		const { category } = item;
		if (category !== "clothes" && category !== "jewellery") return [];
		const sizes = item.sizes.filter(({ size }) => size !== "");
		return [
			{
				id: item.id,
				name: item.name,
				category,
				person: item.person ?? "both",
				kind: item.type ?? undefined,
				price: item.price ?? 0,
				worth: item.worth ?? 0,
				colour: item.colour ?? "",
				occasions: item.occasions,
				sizes: sizes.map(({ size }) => size),
				parts: item.included,
				code: item.code ?? undefined,
				isPrivate: item.isPrivate,
				deposit: item.deposit ?? 0,
				note: item.note ?? undefined,
				photos: item.photos.map(photoPath),
				vendor: shop,
				off: item.status === "paused",
				hasBookings: leads.some((lead) =>
					lead.items.some(({ listingId }) => listingId === item.id),
				),
				stock: Object.fromEntries(
					item.sizes.map(({ size, pieces, isAvailable }) => [
						size,
						{
							pieces,
							closed: !isAvailable,
							booked: bookedDays(leads, item.id, size, dateOf(now)),
						},
					]),
				),
			},
		];
	});
}

const openStatuses: BookingStatus[] = ["New", "Waiting", "Accepted"];

function choicesFor(lead: Lead, listings: LenderListing[]) {
	if (isService(lead.category) || !openStatuses.includes(lead.status)) {
		return [];
	}
	return listings
		.filter(({ off }) => !off)
		.map((listing) => {
			const freeSizes = listing.sizes.filter(
				(size) => freePieces(listing, size, lead, lead) > 0,
			);
			const hasSizes = listing.sizes.length > 0;
			return {
				listingId: listing.id,
				name: listing.name,
				price: listing.price * lead.days,
				hasSizes,
				freeSizes,
				isFree: hasSizes
					? freeSizes.length > 0
					: freePieces(listing, "", lead, lead) > 0,
			};
		});
}

function toLender(raw: Raw, now: number): LenderData | null {
	const { me, business, planInfo } = raw;
	const member = me.lenders.find(({ id }) => id === raw.lenderId);
	if (member && raw.staffBlocked) {
		return {
			status: "closed",
			role: member.role,
			businesses: me.lenders.map(({ id, name, role }) => ({
				id,
				name,
				role,
				isCurrent: id === member.id,
			})),
			hidden: true,
			isUnpaid: false,
			onBasic: false,
			listings: [],
			leads: [],
		};
	}
	if (!member || !business) return null;
	const base = raw.leads.map((lead) => toLead(lead, business.kind, now));
	const shop = toShop(raw, business);
	const listings = toListings(raw, shop, base, now);
	const leads = base.map((lead) => ({
		...lead,
		choices: choicesFor(lead, listings),
	}));
	return {
		status: business.status,
		rejectReason: business.rejectReason ?? undefined,
		role: member.role,
		businesses: me.lenders.map(({ id, name, role }) => ({
			id,
			name,
			role,
			isCurrent: id === member.id,
		})),
		hidden: business.status !== "approved",
		isUnpaid: planInfo?.locked ?? business.locked,
		onBasic: (planInfo?.plan ?? business.plan) === "basic",
		members: raw.members?.map(({ email, name, role }) => ({
			email,
			name: name ?? undefined,
			role,
		})),
		plan: raw.planInfo && toPlan(raw, now),
		shop,
		listings,
		leads,
	};
}

function questionOf(lead: CustomerLead, today: string) {
	const { request } = lead;
	if (
		request?.type === "cancel" &&
		request.by === "lender" &&
		(request.status === "pending" || request.status === "approved") &&
		request.customerConfirms === null
	) {
		return "cancelled" as const;
	}
	const answerable = (answerableStatuses as readonly string[]).includes(
		lead.status,
	);
	return answerable && lead.answer === null && lastDay(lead) < today
		? ("booked" as const)
		: undefined;
}

function toBooking(lead: CustomerLead, now: number): Booking {
	const request = lead.request?.status === "pending" ? lead.request : null;
	return {
		ref: lead.ref,
		lenderId: lead.lender.id,
		lenderName: lead.lender.name,
		lenderPhone: lead.lender.phone,
		lenderWhatsapp: lead.lender.whatsapp,
		category: lead.items[0]?.category ?? "clothes",
		photo: lead.items[0]?.photo ? photoPath(lead.items[0].photo) : undefined,
		items: lead.items.map(toItem),
		date: lead.date,
		newDate:
			request?.type === "date_change"
				? (request.newDate ?? undefined)
				: undefined,
		newTime:
			request?.type === "date_change"
				? (request.newTime ?? undefined)
				: undefined,
		time: lead.time ?? undefined,
		days: lead.days,
		out: lead.date,
		back: lastDay(lead),
		channel: channelNames[lead.channel],
		status: statusNames[lead.status],
		price: lead.amount ?? lead.listedTotal ?? 0,
		...holdOf(lead.items, now),
		replyBy: replyOf(lead),
		question: questionOf(lead, dateOf(now)),
		canReview: lead.answer === true && !lead.review,
		review: lead.review
			? {
					stars: lead.review.rating,
					text: lead.review.comment ?? "",
					isPublic: lead.isReviewPublic,
				}
			: undefined,
		adminSays: answerOf(lead.adminSays),
		answersDiffer: lead.answersDiffer,
		cancelReason:
			lead.request?.type === "cancel"
				? (lead.request.reason ?? undefined)
				: undefined,
	};
}

const creditDays = billDays.creditEnds - billDays.due;

function toBill(
	{ id, month, amount, dueOn, paidAt }: PlanInfo["fees"][number],
	lender: string,
	today: string,
): Bill {
	const creditEnds = addDays(dueOn, creditDays);
	const state = paidAt
		? "paid"
		: today > creditEnds
			? "hidden"
			: today > dueOn
				? "credit"
				: "due";
	const end = state === "credit" ? creditEnds : dueOn;
	return {
		id,
		lender,
		month,
		amount,
		due: dueOn,
		creditEnds,
		state,
		daysLeft:
			state === "due" || state === "credit" ? daysBetween(today, end) : 0,
	};
}

function nextMonthStart(today: string) {
	const [year, month] = today.split("-").map(Number) as [number, number];
	return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
}

function toPlan(raw: Raw, now: number): Plan | undefined {
	const { planInfo, business, result } = raw;
	if (!planInfo || !business) return undefined;
	const today = dateOf(now);
	const { free, fees, plan, nextPlan, startsOn, price } = planInfo;
	const isEarly = !!free && today <= free.atLeastUntil;
	const isOpen =
		!!free &&
		today < free.atMostUntil &&
		free.leads < freePeriod.leads &&
		free.bookings < freePeriod.bookings;
	const latest = fees.find(({ paidAt }) => !paidAt) ?? fees[0];
	return {
		name: plan,
		next: nextPlan && startsOn ? { name: nextPlan, startsOn } : undefined,
		changeStartsOn: nextMonthStart(today),
		month: price,
		freeUntil:
			plan === "full" && free && (isEarly || isOpen)
				? isEarly
					? free.atLeastUntil
					: free.atMostUntil
				: undefined,
		nextBill: nextMonthStart(today),
		bill: latest && toBill(latest, business.name, today),
		result,
	};
}

function toAdmin(raw: Raw, now: number): AdminData | null {
	if (!raw.me.isAdmin) return null;
	return {
		measures: [],
		searches: [],
		steps: [],
		targets: [],
		applicants: raw.applicants.map((business, index) => ({
			id: business.id,
			phone: business.phone,
			items: raw.applicantItems[index]?.map((item) => ({
				name: item.name,
				price: item.price,
				photos: item.photos.map(photoPath),
			})),
			name: business.name,
			category: categoryOfKind(business.kind),
			area: business.area,
			sent: dateOf(Date.parse(business.createdAt)),
			photos: [
				...(business.profile.photos ?? []),
				...(business.coverPhotoKey ? [business.coverPhotoKey] : []),
			].map(photoPath),
			instagram: business.profile.instagram || undefined,
		})),
		checks: raw.disputes.map(({ lead, lender, lenderSays, customerSays }) => ({
			ref: lead.ref,
			lender: lender.name,
			customer: lead.customerName ?? "",
			lenderSays: answerOf(lenderSays),
			customerSays: answerOf(customerSays),
		})),
		cancellations: raw.cancellations.map((item) => ({
			ref: item.lead.ref,
			lender: item.lender.name,
			customer: item.lead.customerName ?? "",
			item: item.lead.items.map(({ name }) => name).join(", "),
			date: item.lead.date,
			by: item.by,
			reason: item.reason ?? "",
			note: item.note ?? "",
			proof: item.hasProof ? `/proofs/${item.requestId}` : undefined,
			customerSays: answerOf(item.lead.request?.customerConfirms),
		})),
		reports: raw.reported.map(({ id, lender, comment }) => ({
			id: String(id),
			about: lender.name,
			reason: "Feedback reported",
			note: comment ?? "",
			feedbackId: String(id),
		})),
		bills: raw.fees.map((fee) => toBill(fee, fee.lender.name, dateOf(now))),
	};
}

function toAccount(raw: Raw | null, now: number): AccountData {
	const me = raw?.me;
	return {
		now,
		live: true,
		role: !me
			? null
			: me.isAdmin
				? "admin"
				: me.lenders.length > 0
					? "lender"
					: "customer",
		name: me?.name ?? null,
		phone: me?.phone ?? "",
		bookings: raw?.myLeads.map((lead) => toBooking(lead, now)) ?? [],
		alerts: [],
		notices: raw?.notifications?.map(toNotice) ?? [],
		stock: {},
		artists: {},
		feedback:
			raw?.reported.map((item) => ({
				id: String(item.id),
				kind: item.listingId === null ? "shops" : "listings",
				target: item.listingId ?? item.lender.id,
				name: item.name,
				stars: item.rating,
				text: item.comment ?? "",
				photos: item.photos.map(photoPath),
				booked: item.booked,
				date: dateOf(Date.parse(item.date)),
				mine: false,
			})) ?? [],
		lender: raw ? toLender(raw, now) : null,
		admin: raw ? toAdmin(raw, now) : null,
	};
}

export async function getLiveLeadTarget(
	request: Request,
	context: AppLoadContext,
	ref: string,
) {
	const me = await getMe(context);
	if (!me) return { to: "/sign-in" };
	const mine = await read<CustomerLead[]>(context, "/leads").catch(() => []);
	if (mine.some((lead) => lead.ref === ref)) return { to: "/bookings" };
	const current = chosenLender(request, me);
	const ids = [current, ...me.lenders.map(({ id }) => id)].filter(
		(id, at, all) => id !== undefined && all.indexOf(id) === at,
	);
	for (const id of ids) {
		const leads = await read<LenderLead[]>(
			context,
			`/business/${id}/leads`,
		).catch(() => []);
		if (leads.some((lead) => lead.ref === ref)) {
			return {
				to: `/lender?booking=${encodeURIComponent(ref)}`,
				cookie:
					id === current
						? undefined
						: `business=${id}; Path=/; Max-Age=${yearInSeconds}; SameSite=Lax; HttpOnly`,
			};
		}
	}
	return { to: me.lenders.length > 0 ? "/lender" : "/bookings" };
}

export async function getLiveExport(
	request: Request,
	context: AppLoadContext,
	before: number,
) {
	const me = await getMe(context);
	const lenderId = me && chosenLender(request, me);
	if (!me || !lenderId) return null;
	const base = `/business/${lenderId}`;
	const [business, page] = await Promise.all([
		read<BusinessInfo>(context, base),
		read<{ bookings: LenderLead[]; next: number | null }>(
			context,
			`${base}/bookings/export${before ? `?before=${before}` : ""}`,
		),
	]);
	const now = Date.now();
	return {
		leads: page.bookings.map((lead) => ({
			...toLead(lead, business.kind, now),
			choices: [],
		})),
		next: page.next,
	};
}

export async function getLiveAccount(
	request: Request,
	context: AppLoadContext,
) {
	const me = await getMe(context);
	const raw = me ? await loadRaw(context, request, me) : null;
	return toAccount(raw, Date.now());
}

export async function getLiveStart(
	request: Request,
	context: AppLoadContext,
): Promise<StoreStart | null> {
	const me = await getMe(context);
	if (!me) return null;
	const raw = await loadRaw(context, request, me);
	return {
		account: toAccount(raw, Date.now()),
		saved: {
			date: "",
			time: "",
			days: 1,
			distance: 100,
			sizes: {},
			cart: [],
			liked: { listings: [], shops: [] },
			readNotices: [],
		},
		listings: [],
		lenders: [],
	};
}

function find<Item extends { ref: string }>(list: Item[], ref: string) {
	const found = list.find((item) => item.ref === ref);
	if (!found) throw new ApiRefused("This booking was not found.");
	return found;
}

function proofFile(dataUrl: string) {
	const [head, body] = dataUrl.split(",");
	const type = head.match(/data:([^;]+)/)?.[1] ?? "image/webp";
	const bytes = Uint8Array.from(atob(body), (letter) => letter.charCodeAt(0));
	return new File([bytes], "proof", { type });
}

function packageIds(raw: Raw, items: BookingItem[]) {
	return items.flatMap(({ listingId, name, size }) => {
		const id = listingId ?? raw.listings.find((item) => item.name === name)?.id;
		return id ? [{ listingId: id, ...(size ? { size } : {}) }] : [];
	});
}

function bookingBody(raw: Raw, form: BookingForm, old?: LenderLead) {
	const isArtist = raw.business?.kind !== "shop";
	const hasGoneOut = !!old?.items.some(({ wentOutAt }) => wentOutAt);
	const date = isArtist ? (form.jobs[0]?.date ?? form.out) : form.out;
	const body: ShopBookingInput = {
		name: form.customer,
		phone: form.phone,
		amount: form.amount > 0 ? form.amount : null,
		date: hasGoneOut && old ? old.date : date,
		days: isArtist
			? 1
			: Math.min(90, Math.max(1, daysBetween(form.out, form.back) + 1)),
		outOn: hasGoneOut && old?.outOn ? old.outOn : form.out,
		backOn: form.back,
	};
	if (isArtist) body.jobs = form.jobs;
	if (!hasGoneOut) body.items = packageIds(raw, form.items);
	return body;
}

function photoKey(photo: string) {
	return photo.startsWith("/photos/") ? photo.slice("/photos/".length) : null;
}

async function upload(context: AppLoadContext, raw: Raw, photos: string[]) {
	const keys: string[] = [];
	for (const photo of photos) {
		const key = photoKey(photo);
		if (key) keys.push(key);
		if (!photo.startsWith("data:")) continue;
		const form = new FormData();
		form.set("photo", proofFile(photo));
		const response = await callApi(
			context,
			`/business/${raw.lenderId}/photos`,
			{
				method: "POST",
				body: form,
			},
		);
		const data = await response.json<{ key?: string; message?: string }>();
		if (!response.ok || !data.key) {
			throw new ApiRefused(data.message ?? "This photo did not upload.");
		}
		keys.push(data.key);
	}
	return keys;
}

function listingBody(form: ListingForm, photos: string[]) {
	const sizes = form.sizes.length > 0 ? form.sizes : [""];
	return {
		name: form.name,
		category: form.category,
		person: form.person,
		type: form.kind ?? null,
		colour: form.colour || null,
		code: form.code || null,
		isPrivate: !!form.isPrivate,
		price: form.price || null,
		worth: form.worth || null,
		deposit: form.deposit ?? null,
		note: form.note || null,
		included: form.category === "jewellery" ? (form.parts ?? []) : [],
		occasions: form.occasions,
		photos,
		sizes: sizes.map((size) => ({
			size,
			pieces: form.stock[size]?.pieces ?? 1,
			isAvailable: !form.stock[size]?.closed,
		})),
	};
}

function packageBody(raw: Raw, item: ShopPackage, isPrivate: boolean) {
	return {
		name: item.name,
		category: raw.business?.kind,
		person: "both",
		type: item.kind ?? null,
		price: item.price || null,
		venue: (item.where && places[item.where]) ?? null,
		included: item.included ?? [],
		note: item.note || null,
		isPrivate,
		sizes: [{ size: "", pieces: 1, isAvailable: true }],
	};
}

async function sendRows(
	context: AppLoadContext,
	path: string,
	rows: unknown[],
	numbers: number[],
	save: boolean,
) {
	const problems: string[] = [];
	for (let at = 0; at < rows.length; at += 25) {
		const response = await callApi(context, path, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ rows: rows.slice(at, at + 25), save }),
		});
		const data = await response.json<ImportResult & { message?: string }>();
		if (!response.ok)
			throw new ApiRefused(data.message ?? "This did not save.");
		for (const { row, message, code } of data.problems) {
			problems.push(
				`Row ${numbers[at + row] ?? at + row + 1}: ${plainProblem(code, message ?? "")}`,
			);
		}
	}
	return problems;
}

async function importRows(
	context: AppLoadContext,
	sends: { path: string; rows: unknown[]; numbers: number[] }[],
) {
	for (const save of [false, true]) {
		const problems: string[] = [];
		for (const { path, rows, numbers } of sends) {
			problems.push(...(await sendRows(context, path, rows, numbers, save)));
		}
		if (problems.length > 0) {
			throw new ApiRefused(
				`Nothing was saved. ${problems.slice(0, 10).join(". ")}${problems.length > 10 ? `. And ${problems.length - 10} more.` : ""}`,
			);
		}
	}
}

function shopUpdate(raw: Raw, form: ShopForm, keys: string[]) {
	const isShop = raw.business
		? raw.business.kind === "shop"
		: form.category !== "feta" && form.category !== "makeup";
	return {
		name: form.name,
		area: form.area,
		address: form.address ?? "",
		phone: form.phone,
		whatsapp: form.whatsapp || form.phone,
		styles: form.styles ?? [],
		...(isShop ? {} : { teams: form.teams }),
		profile: {
			instagram: form.instagram ?? "",
			showInstagram: form.showInstagram,
			mapsLink: form.mapsLink ?? "",
			hours: form.hours ?? "",
			about: form.about ?? "",
			years: form.years ?? null,
			team: form.team ?? null,
			travelKm: form.travelKm ?? null,
			...(isShop ? { photos: keys.slice(0, -1) } : { photos: keys }),
		},
		...(isShop ? { coverPhotoKey: keys.at(-1) ?? null } : {}),
	};
}

function packageOf(raw: Raw, name: string) {
	const found = raw.listings.find((item) => item.name === name);
	if (!found) throw new ApiRefused("This item was not found.");
	return found;
}

function shopBody(lead: LenderLead, jobs: BookingForm["jobs"]) {
	const body: ShopBookingInput = {
		name: lead.customerName ?? "",
		phone: lead.customerPhone ?? "",
		amount: lead.amount,
		date: lead.date,
		days: lead.days,
		outOn: lead.outOn ?? lead.date,
		backOn: lead.backOn ?? lastDay(lead),
		jobs,
	};
	return body;
}

async function act(
	context: AppLoadContext,
	raw: Raw,
	action: Action,
): Promise<{ warnings?: string[]; cookie?: string }> {
	const base = `/business/${raw.lenderId}`;
	const lenderLead = (ref: string) => find(raw.leads, ref);
	const myLead = (ref: string) => find(raw.myLeads, ref);
	const done = (warnings: string[]) => ({ warnings });

	if (action.type === "signOut") {
		await context.auth?.client.auth.signOut();
		return {};
	}
	if (action.type === "switchBusiness") {
		const cookie = `business=${action.id}; Path=/; Max-Age=${yearInSeconds}; SameSite=Lax; HttpOnly`;
		return { cookie };
	}
	if (action.type === "lead") {
		const { id } = lenderLead(action.ref);
		const path = `${base}/leads/${id}`;
		const { change } = action;
		if (change === "acceptDate" || change === "declineDate") {
			return done(
				await write(context, "POST", `${path}/date-change`, {
					accept: change === "acceptDate",
				}),
			);
		}
		if (change === "keepCleaningDay" || change === "skipCleaningDay") {
			return done(
				await write(context, "POST", `${path}/cleaning`, {
					mark: change === "keepCleaningDay",
				}),
			);
		}
		return done(
			await write(context, "POST", path, {
				action: leadActions[change],
				...(action.jobs ? { jobs: action.jobs } : {}),
			}),
		);
	}
	if (action.type === "booked") {
		const { id } = lenderLead(action.ref);
		return done(
			await write(context, "POST", `${base}/leads/${id}/booking`, {
				amount: action.amount,
				items: packageIds(raw, action.items),
				outOn: action.out,
				backOn: action.back,
				jobs: action.jobs,
			}),
		);
	}
	if (action.type === "saveJobs") {
		const lead = lenderLead(action.ref);
		if (lead.channel !== "shop") {
			return done(
				await write(context, "PUT", `${base}/leads/${lead.id}/jobs`, {
					jobs: action.jobs,
				}),
			);
		}
		return done(
			await write(
				context,
				"PUT",
				`${base}/bookings/${lead.id}`,
				shopBody(lead, action.jobs),
			),
		);
	}
	if (action.type === "move") {
		const lead = lenderLead(action.ref);
		const warnings = [];
		for (const id of action.items) {
			const item = lead.items.find((line) => line.id === id);
			if (!item) continue;
			warnings.push(
				...(await write(
					context,
					"POST",
					`${base}/bookings/${lead.id}/items/${item.id}`,
					{ action: action.to },
				)),
			);
		}
		return done(warnings);
	}
	if (action.type === "saveBooking") {
		const { booking } = action;
		const old = booking.ref ? lenderLead(booking.ref) : undefined;
		const body = bookingBody(raw, booking, old);
		return done(
			old
				? await write(context, "PUT", `${base}/bookings/${old.id}`, body)
				: await write(context, "POST", `${base}/bookings`, body),
		);
	}
	if (action.type === "cancelShopBooking") {
		const { id } = lenderLead(action.ref);
		return done(await write(context, "POST", `${base}/bookings/${id}/cancel`));
	}
	if (action.type === "closeDay") {
		const { date, closed } = action;
		return done(
			await write(context, "POST", `${base}/closed-days`, { date, closed }),
		);
	}
	if (action.type === "cancelBooking") {
		const form = new FormData();
		form.set("reason", action.reason);
		if (action.note) form.set("note", action.note);
		if (action.proof) form.set("proof", proofFile(action.proof));
		const own = raw.leads.find(({ ref }) => ref === action.ref);
		const path = own
			? `${base}/leads/${own.id}/cancellation`
			: `/leads/${myLead(action.ref).id}/cancellation`;
		return done(await write(context, "POST", path, form));
	}
	if (action.type === "moveDate") {
		const { id } = myLead(action.ref);
		return done(
			await write(context, "POST", `/leads/${id}/date-change`, {
				date: action.date,
				...(action.time ? { time: action.time } : {}),
			}),
		);
	}
	if (action.type === "cancelEnquiry") {
		const { id } = myLead(action.ref);
		return done(await write(context, "POST", `/leads/${id}/cancel`));
	}
	if (action.type === "answer") {
		const lead = myLead(action.ref);
		const yes = action.answer === "yes";
		const asked = questionOf(lead, dateOf(Date.now()));
		return done(
			asked === "cancelled"
				? await write(
						context,
						"POST",
						`/leads/${lead.id}/cancellation/confirm`,
						{ confirms: yes },
					)
				: await write(context, "POST", `/leads/${lead.id}/answer`, {
						booked: yes,
					}),
		);
	}
	if (action.type === "review") {
		const { id } = myLead(action.ref);
		return done(
			await write(context, "POST", `/leads/${id}/answer`, {
				booked: true,
				rating: action.stars,
				...(action.text.trim() ? { comment: action.text.trim() } : {}),
			}),
		);
	}
	if (action.type === "saveListing") {
		const { listing } = action;
		const photos = await upload(context, raw, listing.photos);
		const body = listingBody(listing, photos);
		const path = `${base}/listings`;
		await (listing.id
			? write(context, "PATCH", `${path}/${listing.id}`, body)
			: write(context, "POST", path, body));
		return {};
	}
	if (action.type === "toggleListing") {
		await write(context, "PATCH", `${base}/listings/${action.id}`, {
			status: action.off ? "paused" : "live",
		});
		return {};
	}
	if (action.type === "import") {
		const itemRows = [
			...action.listings.map((form) => listingBody(form, [])),
			...action.packages.map((item) => packageBody(raw, item, true)),
		];
		await importRows(context, [
			{
				path: `${base}/listings/import`,
				rows: itemRows,
				numbers: action.numbers.slice(0, itemRows.length),
			},
			{
				path: `${base}/bookings/import`,
				rows: action.bookings.map((form) => bookingBody(raw, form)),
				numbers: action.numbers.slice(itemRows.length),
			},
		]);
		return {};
	}
	if (action.type === "addMember") {
		return done(
			await write(context, "POST", `${base}/members`, { email: action.email }),
		);
	}
	if (action.type === "removeMember") {
		const member = raw.members?.find(({ email }) => email === action.email);
		if (!member) throw new ApiRefused("This person is not on your staff list.");
		return done(await write(context, "DELETE", `${base}/members/${member.id}`));
	}
	if (action.type === "changePlan") {
		return done(
			await write(context, "PUT", `${base}/plan`, { plan: action.plan }),
		);
	}
	if (action.type === "markPaid") {
		return done(
			await write(context, "PATCH", `/admin/fees/${action.id}`, { paid: true }),
		);
	}
	if (action.type === "addPayment") {
		const lead = lenderLead(action.ref);
		return done(
			await write(
				context,
				"POST",
				`${base}/bookings/${lead.id}/payments`,
				action.payment,
			),
		);
	}
	if (action.type === "removePayment") {
		const lead = lenderLead(action.ref);
		return done(
			await write(
				context,
				"DELETE",
				`${base}/bookings/${lead.id}/payments/${action.id}`,
			),
		);
	}
	if (action.type === "showListing") {
		await write(context, "PATCH", `${base}/listings/${action.id}`, {
			isPrivate: !action.shown,
		});
		return {};
	}
	if (action.type === "deleteListing") {
		await write(context, "DELETE", `${base}/listings/${action.id}`);
		return {};
	}
	if (action.type === "savePackage") {
		const { oldName, item, isPrivate } = action;
		const body = packageBody(raw, item, isPrivate);
		await (oldName
			? write(
					context,
					"PATCH",
					`${base}/listings/${packageOf(raw, oldName).id}`,
					body,
				)
			: write(context, "POST", `${base}/listings`, body));
		const before = raw.business?.profile.photos ?? [];
		const photos = await upload(context, raw, action.photos);
		if (photos.join() !== before.join()) {
			await write(context, "PATCH", base, { profile: { photos } });
		}
		return {};
	}
	if (action.type === "showPackage") {
		const { id } = packageOf(raw, action.name);
		await write(context, "PATCH", `${base}/listings/${id}`, {
			isPrivate: !action.shown,
		});
		return {};
	}
	if (action.type === "deletePackage") {
		const { id } = packageOf(raw, action.name);
		await write(context, "DELETE", `${base}/listings/${id}`);
		return {};
	}
	if (action.type === "saveShop") {
		const keys = await upload(context, raw, action.shop.photos ?? []);
		await write(context, "PATCH", base, shopUpdate(raw, action.shop, keys));
		return {};
	}
	if (action.type === "register") {
		const { shop } = action;
		const kind = kindOf(shop.category);
		const { profile, coverPhotoKey, ...fields } = shopUpdate(
			{ ...raw, business: undefined },
			shop,
			[],
		);
		const { photos, ...rest } = profile;
		const response = await callApi(context, "/business", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ ...fields, kind, profile: rest }),
		});
		const data = await response.json<{ id?: number; message?: string }>();
		if (!response.ok || !data.id) {
			throw new ApiRefused(data.message ?? "This did not save.");
		}
		return {
			cookie: `business=${data.id}; Path=/; Max-Age=${yearInSeconds}; SameSite=Lax; HttpOnly`,
		};
	}
	if (action.type === "checkApplicant") {
		return done(
			await write(context, "PATCH", `/admin/lenders/${action.id}`, {
				status: action.approve ? "approved" : "rejected",
				...(action.reason ? { reason: action.reason } : {}),
			}),
		);
	}
	if (action.type === "readNotices") {
		return done(await write(context, "POST", "/me/notifications/read"));
	}
	if (action.type === "removeFeedback") {
		return done(await write(context, "DELETE", `/admin/feedback/${action.id}`));
	}
	if (action.type === "dismissReport") {
		return done(
			await write(context, "DELETE", `/admin/feedback/${action.id}/reports`),
		);
	}
	if (action.type === "checkAnswer") {
		const { lead } = find(
			raw.disputes.map((item) => ({ ...item, ref: item.lead.ref })),
			action.ref,
		);
		return done(
			await write(context, "PATCH", `/admin/disputes/${lead.id}`, {
				booked: action.booked,
			}),
		);
	}
	if (action.type === "checkCancellation") {
		const { requestId } = find(
			raw.cancellations.map((item) => ({ ...item, ref: item.lead.ref })),
			action.ref,
		);
		return done(
			await write(context, "PATCH", `/admin/cancellations/${requestId}`, {
				approve: action.approve,
			}),
		);
	}
	throw new ApiRefused(notReady);
}

type Need =
	| "business"
	| "listings"
	| "leads"
	| "myLeads"
	| "members"
	| "disputes"
	| "cancellations";

const needs: Partial<Record<Action["type"], Need[]>> = {
	lead: ["leads"],
	booked: ["leads", "listings"],
	saveJobs: ["leads"],
	move: ["leads"],
	saveBooking: ["leads", "listings", "business"],
	cancelShopBooking: ["leads"],
	addPayment: ["leads"],
	removePayment: ["leads"],
	cancelBooking: ["leads", "myLeads"],
	moveDate: ["myLeads"],
	cancelEnquiry: ["myLeads"],
	answer: ["myLeads"],
	review: ["myLeads"],
	import: ["listings", "business"],
	savePackage: ["listings", "business"],
	showPackage: ["listings"],
	deletePackage: ["listings"],
	saveShop: ["business"],
	removeMember: ["members"],
	checkAnswer: ["disputes"],
	checkCancellation: ["cancellations"],
};

async function loadFor(
	context: AppLoadContext,
	request: Request,
	me: Me,
	action: Action,
): Promise<Raw> {
	const lenderId = chosenLender(request, me);
	const base = `/business/${lenderId}`;
	const wanted = needs[action.type] ?? [];
	const has = (need: Need) => wanted.includes(need);
	const today = dateOf(Date.now());
	const [business, listings, appLeads, register, earlier, myLeads, members] =
		await Promise.all([
			lenderId && has("business")
				? read<BusinessInfo>(context, base)
				: undefined,
			lenderId && has("listings")
				? read<BusinessListing[]>(context, `${base}/listings`)
				: [],
			lenderId && has("leads")
				? read<LenderLead[]>(context, `${base}/leads`)
				: [],
			lenderId && has("leads")
				? read<Register>(
						context,
						`${base}/register?from=${today}&to=${addDays(today, 89)}`,
					)
				: undefined,
			lenderId && has("leads")
				? read<Register>(
						context,
						`${base}/register?from=${addDays(today, -90)}&to=${addDays(today, -1)}`,
					)
				: undefined,
			has("myLeads") ? read<CustomerLead[]>(context, "/leads") : [],
			lenderId && has("members")
				? read<ApiMember[]>(context, `${base}/members`)
				: undefined,
		]);
	const [disputes, cancellations] = await Promise.all([
		has("disputes") ? read<DisputeCase[]>(context, "/admin/disputes") : [],
		has("cancellations")
			? read<CancelCase[]>(context, "/admin/cancellations")
			: [],
	]);
	return {
		me,
		lenderId,
		business,
		listings,
		leads: mergeBookings(appLeads, [
			...(earlier?.bookings ?? []),
			...(register?.bookings ?? []),
		]),
		closedDays: [],
		myLeads,
		applicants: [],
		cancellations,
		disputes,
		reported: [],
		applicantItems: [],
		fees: [],
		members,
	};
}

const tooMany = "Too many requests, wait a minute";

export async function runLiveAction(
	request: Request,
	context: AppLoadContext,
): Promise<{ result: ActionResult; cookie?: string }> {
	const action = await request.json<Action>();
	const me = await getMe(context);
	if (!me) {
		return {
			result: {
				account: toAccount(null, Date.now()),
				refused: "Sign in first",
			},
		};
	}
	let outcome: { warnings?: string[]; cookie?: string; refused?: string } = {};
	try {
		const raw = await loadFor(context, request, me, action);
		outcome = await act(context, raw, action);
	} catch (error) {
		if (error instanceof ApiFailed && error.status === 429) {
			return { result: { refused: tooMany } };
		}
		if (!(error instanceof ApiRefused)) throw error;
		outcome = { refused: error.message };
	}
	const next = new Request(request.url, {
		headers: outcome.cookie
			? { Cookie: outcome.cookie.split(";")[0] }
			: request.headers,
	});
	const { warnings, refused, cookie } = outcome;
	try {
		const after = await getMe(context);
		const account = toAccount(
			after ? await loadRaw(context, next, after) : null,
			Date.now(),
		);
		return { result: { account, warnings, refused }, cookie };
	} catch (error) {
		if (error instanceof ApiFailed && error.status === 429) {
			return { result: { warnings, refused: refused ?? tooMany }, cookie };
		}
		throw error;
	}
}
