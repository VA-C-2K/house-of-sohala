import {
	type Db,
	type Lead,
	type Lender,
	type Listing,
	type ListingSize,
	Op,
	type Transaction,
	type User,
} from "@sohala/db";
import {
	activeBookingStatuses,
	appChannels,
	type CustomerLead,
	type EnquiryResult,
	enquiryHoldHours,
	type LeadChannel,
	type LeadView,
	type LenderLead,
	maxActiveHolds,
	type Review,
	tapChannels,
	type VendorCategory,
} from "@sohala/shared";
import { addDays, indiaDay } from "./availability";
import { isFree, tapHoldUntil } from "./hold";

type Visit = { date: string; time?: string; days: number };
type Choice = { listing: Listing; size: ListingSize | null };

export const isPiece = ({ category }: Listing) =>
	category === "clothes" || category === "jewellery";

export function pickSize(listing: Listing, size?: string) {
	if (!isPiece(listing)) return null;
	if (listing.category === "jewellery") return listing.sizes?.[0] ?? null;
	return size ? listing.sizes?.find((row) => row.size === size) : null;
}

export function lockSizes(
	{ ListingSize }: Db,
	ids: number[],
	transaction: Transaction,
) {
	return ListingSize.findAll({
		where: { id: ids },
		order: [["id", "ASC"]],
		lock: true,
		transaction,
	});
}

export function releaseHolds(
	{ LeadItem }: Db,
	leadId: number,
	transaction: Transaction,
) {
	return LeadItem.update(
		{ holdState: "released", holdUntil: null },
		{ where: { leadId, holdState: ["held", "kept"] }, transaction },
	);
}

export async function lockLead(
	{ Lead, BookingRequest }: Db,
	where: { id: number; channel?: LeadChannel[] } & (
		| { lenderId: number }
		| { customerId: string }
	),
	transaction: Transaction,
) {
	const lead = await Lead.findOne({
		where: { channel: [...appChannels], ...where },
		lock: true,
		transaction,
	});
	if (lead?.status === "date_change_requested") {
		const [lapsed] = await BookingRequest.update(
			{ status: "expired" },
			{
				where: {
					leadId: lead.id,
					status: "pending",
					replyBy: { [Op.lte]: new Date() },
				},
				transaction,
			},
		);
		if (lapsed) await lead.update({ status: "booked" }, { transaction });
	}
	return lead;
}

export const lockLender = (
	{ Lender }: Db,
	id: number,
	transaction: Transaction,
) =>
	Lender.findByPk(id, {
		lock: transaction.LOCK.NO_KEY_UPDATE,
		transaction,
		rejectOnEmpty: true,
	});

const countHolds = (
	{ Lead, LeadItem }: Db,
	customerId: string,
	transaction: Transaction,
) =>
	LeadItem.count({
		where: { holdState: "held", holdUntil: { [Op.gt]: new Date() } },
		include: { model: Lead, as: "lead", where: { customerId }, required: true },
		transaction,
	});

const customerFields = (user: User) => ({
	customerId: user.id,
	customerName: user.name,
	customerPhone: user.phone,
});

export function contact(
	db: Db,
	user: User,
	lender: Lender,
	choice: Choice | null,
	{
		channel,
		date,
		time,
		days,
	}: Visit & { channel: (typeof tapChannels)[number] },
) {
	const { sequelize, Lead, LeadItem, User } = db;
	const listing = choice?.listing;
	const size = choice?.size ?? null;
	return sequelize.transaction(async (transaction) => {
		await User.findByPk(user.id, { lock: true, transaction });
		if (size) await lockSizes(db, [size.id], transaction);
		const mine = await Lead.findAll({
			where: {
				customerId: user.id,
				lenderId: lender.id,
				eventDate: date,
				channel: [...tapChannels],
			},
			include: { model: LeadItem, as: "items" },
			transaction,
		});
		const items = mine.flatMap((lead) => lead.items ?? []);
		const existing = mine.find((lead) => {
			const item = lead.items?.[0];
			return (
				lead.status === "new" &&
				lead.days === days &&
				(item?.listingId ?? null) === (listing?.id ?? null) &&
				(item?.listingSizeId ?? null) === (size?.id ?? null)
			);
		});
		const active = items.find(
			({ listingSizeId, holdState, holdUntil }) =>
				listingSizeId === size?.id &&
				holdState === "held" &&
				holdUntil !== null &&
				holdUntil > new Date(),
		);
		const hasHeldBefore = items.some(
			(item) => item.listingId === listing?.id && item.holdState !== "none",
		);
		const canHold =
			size !== null &&
			!hasHeldBefore &&
			(await countHolds(db, user.id, transaction)) < maxActiveHolds &&
			(await isFree(db, size, date, {
				to: addDays(date, days - 1),
				skip: { customerId: user.id, eventDate: date },
				transaction,
			}));
		const hold = canHold
			? { holdState: "held" as const, holdUntil: tapHoldUntil() }
			: { holdState: "none" as const, holdUntil: null };
		const holdUntil = hold.holdUntil ?? active?.holdUntil ?? null;

		if (existing) {
			if (canHold) await existing.items?.[0]?.update(hold, { transaction });
			return { ref: existing.ref, holdUntil, newLeadId: null };
		}
		const lead = await Lead.create(
			{
				...customerFields(user),
				lenderId: lender.id,
				channel,
				eventDate: date,
				eventTime: time ?? null,
				days,
				status: "new",
				listedTotal: listing?.price ? listing.price * days : null,
			},
			{ transaction },
		);
		if (listing) {
			await LeadItem.create(
				{
					...hold,
					leadId: lead.id,
					listingId: listing.id,
					listingSizeId: size?.id ?? null,
					price: listing.price,
				},
				{ transaction },
			);
		}
		return { ref: lead.ref, holdUntil, newLeadId: lead.id };
	});
}

export function sendEnquiry(
	db: Db,
	user: User,
	choices: Choice[],
	busyLenders: Set<number>,
	{ date, time, days }: Visit,
) {
	const { sequelize, Lead, LeadItem, User } = db;
	return sequelize.transaction(async (transaction) => {
		await User.findByPk(user.id, { lock: true, transaction });
		await lockSizes(
			db,
			choices.flatMap(({ size }) => size?.id ?? []),
			transaction,
		);
		const mine = await Lead.findAll({
			where: {
				customerId: user.id,
				eventDate: date,
				[Op.or]: [
					{ status: "waiting", replyBy: { [Op.gt]: new Date() } },
					{ status: ["accepted", ...activeBookingStatuses] },
				],
			},
			include: { model: LeadItem, as: "items" },
			transaction,
		});
		const sentItems = mine.flatMap((lead) => lead.items ?? []);
		const result: EnquiryResult = { sent: [], skipped: [] };
		const ready = new Map<number, Choice[]>();
		let holds = await countHolds(db, user.id, transaction);

		for (const choice of choices) {
			const { listing, size } = choice;
			const isSent = sentItems.some(
				(item) =>
					item.listingId === listing.id &&
					item.listingSizeId === (size?.id ?? null),
			);
			let reason: EnquiryResult["skipped"][number]["reason"] | undefined;
			if (isSent) reason = "already_sent";
			else if (busyLenders.has(listing.lenderId)) reason = "busy";
			else if (
				size &&
				!(await isFree(db, size, date, {
					to: addDays(date, days - 1),
					skip: { customerId: user.id, eventDate: date },
					transaction,
				}))
			) {
				reason = "full";
			} else if (size && holds >= maxActiveHolds) {
				reason = "hold_limit";
			}
			if (reason) {
				result.skipped.push({
					listingId: listing.id,
					size: size?.size || undefined,
					reason,
				});
			} else {
				if (size) holds += 1;
				const list = ready.get(listing.lenderId) ?? [];
				ready.set(listing.lenderId, [...list, choice]);
			}
		}

		const holdUntil = new Date(Date.now() + enquiryHoldHours * 60 * 60 * 1000);
		for (const [lenderId, list] of ready) {
			const isService = list.some(({ listing }) => !isPiece(listing));
			const length = isService ? 1 : days;
			const lead = await Lead.create(
				{
					...customerFields(user),
					lenderId,
					channel: "enquiry",
					eventDate: date,
					eventTime: isService ? (time ?? null) : null,
					days: length,
					status: "waiting",
					replyBy: holdUntil,
					listedTotal: list.reduce(
						(sum, { listing }) => sum + (listing.price ?? 0) * length,
						0,
					),
				},
				{ transaction },
			);
			await LeadItem.bulkCreate(
				list.map(({ listing, size }) => ({
					leadId: lead.id,
					listingId: listing.id,
					listingSizeId: size?.id ?? null,
					price: listing.price,
					holdState: size ? ("held" as const) : ("none" as const),
					holdUntil: size ? holdUntil : null,
				})),
				{ transaction },
			);
			result.sent.push({
				ref: lead.ref,
				lenderId,
				listingIds: list.map(({ listing }) => listing.id),
			});
		}
		return result;
	});
}

export function cancelEnquiry(db: Db, customerId: string, id: number) {
	return db.sequelize.transaction(async (transaction) => {
		const lead = await lockLead(db, { id, customerId }, transaction);
		if (!lead) return null;
		if (lead.channel !== "enquiry" || lead.status !== "accepted") {
			return "enquiry_cancel_only";
		}
		await releaseHolds(db, lead.id, transaction);
		await lead.update({ status: "cancelled" }, { transaction });
		return lead.id;
	});
}

export async function findLeads(
	db: Db,
	where: {
		id?: number | number[];
		lenderId?: number;
		customerId?: string;
		channel?: LeadChannel[];
	},
	limit = 200,
) {
	const { Lead, LeadItem, Listing, ListingSize, BookingSlot, Lender } = db;
	const { BookingRequest } = db;
	const leads = await Lead.findAll({
		where: { channel: [...appChannels], ...where },
		include: [
			{
				model: LeadItem,
				as: "items",
				include: [
					{
						model: Listing,
						as: "listing",
						attributes: ["name", "category", "photos"],
					},
					{ model: ListingSize, as: "size", attributes: ["size"] },
				],
			},
			{
				model: BookingSlot,
				as: "slots",
				separate: true,
				order: [["id", "ASC"]],
			},
			{
				model: BookingRequest,
				as: "requests",
				separate: true,
				order: [["id", "ASC"]],
			},
			{
				model: Lender,
				as: "lender",
				attributes: ["id", "kind", "name", "phone", "whatsapp"],
			},
		],
		order: [
			["id", "DESC"],
			[{ model: LeadItem, as: "items" }, "id", "ASC"],
		],
		limit,
	});
	const ids = leads.flatMap(({ addedBy, payments }) => [
		...(addedBy ? [addedBy] : []),
		...(payments ?? []).map((payment) => payment.addedBy),
	]);
	const users =
		ids.length > 0
			? await db.User.findAll({
					attributes: ["id", "name"],
					where: { id: [...new Set(ids)] },
					raw: true,
				})
			: [];
	const names = new Map(users.map(({ id, name }) => [id, name]));
	return leads.map((lead) => Object.assign(lead, { names }));
}

export const isPublicReview = ({ adminSays, lenderSays, customerSays }: Lead) =>
	adminSays === true || (adminSays === null && !!lenderSays && !!customerSays);

export const toReview = ({ rating, reviewComment }: Lead): Review | null =>
	rating === null ? null : { rating, comment: reviewComment };

export const sideOf = (lead: Lead, askedBy: string) =>
	askedBy === lead.customerId ? ("customer" as const) : ("lender" as const);

function statusOf(lead: Lead, status: Lead["status"]) {
	if (lead.adminSays !== null && status !== "cancelled") {
		return lead.adminSays ? "completed" : "not_booked";
	}
	if (status !== "booked") return status;
	const today = indiaDay();
	const isDone = lead.slots?.length
		? lead.slots.every(({ endsAt }) => indiaDay(endsAt) < today)
		: !!lead.items?.length && lead.items.every((item) => item.cameBackAt);
	return isDone ? "completed" : status;
}

function toLead(lead: Lead, viewer: "customer" | "lender"): LeadView {
	const now = new Date();
	const isExpired =
		lead.status === "waiting" && lead.replyBy !== null && lead.replyBy <= now;
	const request = lead.requests?.at(-1);
	const isLapsed =
		request?.status === "pending" &&
		request.replyBy !== null &&
		request.replyBy <= now;
	const status =
		lead.status === "date_change_requested" && isLapsed
			? "booked"
			: lead.status;
	return {
		id: lead.id,
		ref: lead.ref,
		channel: lead.channel,
		status: isExpired ? "expired" : statusOf(lead, status),
		date: lead.eventDate,
		time: lead.eventTime?.slice(0, 5) ?? null,
		days: lead.days,
		listedTotal: lead.listedTotal,
		amount: lead.amount,
		replyBy: lead.replyBy?.toISOString() ?? null,
		createdAt: lead.createdAt.toISOString(),
		items: (lead.items ?? []).map((item) => ({
			id: item.id,
			listingId: item.listingId,
			name: item.listing?.name ?? "",
			size: item.size?.size || null,
			price: item.price,
			holdUntil:
				item.holdState === "held" && item.holdUntil && item.holdUntil > now
					? item.holdUntil.toISOString()
					: null,
			wentOutAt: item.wentOutAt?.toISOString() ?? null,
			cameBackAt: item.cameBackAt?.toISOString() ?? null,
			category: item.listing?.category as VendorCategory,
			photo: item.listing?.photos[0] ?? null,
		})),
		request: request
			? {
					type: request.type,
					by: sideOf(lead, request.askedBy),
					status: isLapsed ? "expired" : request.status,
					reason: request.reason,
					note: sideOf(lead, request.askedBy) === viewer ? request.note : null,
					newDate: request.newDate,
					newTime: request.newTime?.slice(0, 5) ?? null,
					replyBy: request.replyBy?.toISOString() ?? null,
					customerConfirms: request.customerConfirms,
				}
			: null,
	};
}

export function toCustomerLead(lead: Lead): CustomerLead {
	const { id, kind, name, phone, whatsapp } = lead.lender as Lender;
	const { adminSays, lenderSays, customerSays } = lead;
	return {
		...toLead(lead, "customer"),
		lender: { id, kind, name, phone, whatsapp },
		answer: customerSays,
		adminSays,
		answersDiffer:
			adminSays === null &&
			lenderSays !== null &&
			customerSays !== null &&
			lenderSays !== customerSays,
		review: toReview(lead),
		isReviewPublic: lead.rating !== null && isPublicReview(lead),
	};
}

export const indiaTime = (time: Date) =>
	new Date(time.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(11, 16);

export function balanceOf({
	amount,
	payments,
}: Pick<Lead, "amount" | "payments">) {
	if (amount === null) return null;
	return (payments ?? []).reduce(
		(left, payment) =>
			payment.kind === "advance" || payment.kind === "rent"
				? left - payment.amount
				: left,
		amount,
	);
}

export function toLenderLead(lead: Lead): LenderLead {
	return {
		...toLead(lead, "lender"),
		addedBy: lead.addedBy ? (lead.names?.get(lead.addedBy) ?? "") : null,
		lenderSays: lead.lenderSays,
		customerSays: lead.customerSays,
		adminSays: lead.adminSays,
		review: isPublicReview(lead) ? toReview(lead) : null,
		cleaningMarked: lead.cleaningMarked,
		payments: (lead.payments ?? []).map((payment) => ({
			...payment,
			addedBy: lead.names?.get(payment.addedBy) ?? "",
		})),
		balance: balanceOf(lead),
		customerName: lead.customerName,
		customerPhone: lead.customerPhone,
		outOn: lead.outOn,
		backOn: lead.backOn,
		jobs: (lead.slots ?? []).map((slot) => ({
			id: slot.id,
			date: indiaDay(slot.startsAt),
			start: indiaTime(slot.startsAt),
			end: indiaTime(slot.endsAt),
			place: slot.place,
			teamId: slot.teamId,
		})),
	};
}
