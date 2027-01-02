import { dateOf } from "./dates";
import type {
	AccountData,
	Action,
	Booking,
	Lead,
	LeadChange,
	LenderData,
	LenderListing,
} from "./types";

type MoveAction = Extract<Action, { type: "move" }>;

function moved(lead: Lead, { items, to }: MoveAction, today: string): Lead {
	const next = lead.items.map((item) => {
		if (item.id === undefined || !items.includes(item.id)) return item;
		return to === "out"
			? { ...item, outOn: item.outOn ?? today }
			: { ...item, backOn: item.backOn ?? today };
	});
	const isFinished = next.every(({ backOn }) => backOn);
	return {
		...lead,
		items: next,
		isActive: !isFinished,
		status: isFinished ? "Completed" : lead.status,
	};
}

function leadAfter(lead: Lead, change: LeadChange): Lead {
	const { cleaning } = lead;
	if (change === "accept") return { ...lead, status: "Accepted", hold: "on" };
	if (change === "decline") {
		return { ...lead, status: "Declined", needsReply: false };
	}
	if (change === "notBooked") {
		return { ...lead, status: "Not booked", needsReply: false };
	}
	if (change === "release") return { ...lead, hold: "over" };
	if (change === "declineDate") {
		return {
			...lead,
			status: "Confirmed",
			newDate: undefined,
			needsReply: false,
		};
	}
	if (cleaning && change === "skipCleaningDay") {
		return { ...lead, cleaning: { ...cleaning, marked: false, asked: true } };
	}
	return lead;
}

function lenderAfter(
	lender: LenderData,
	action: Action,
	today: string,
): LenderData {
	const { listings, leads, shop } = lender;
	if (action.type === "toggleListing") {
		return {
			...lender,
			listings: listings.map((item) =>
				item.id === action.id ? { ...item, off: action.off } : item,
			),
		};
	}
	if (action.type === "deleteListing") {
		return {
			...lender,
			listings: listings.filter(({ id }) => id !== action.id),
		};
	}
	if (action.type === "deletePackage" && shop) {
		const packages = shop.packages?.filter(({ name }) => name !== action.name);
		return { ...lender, shop: { ...shop, packages } };
	}
	if (action.type === "showListing") {
		const { id, shown } = action;
		const canShow = (item: LenderListing) =>
			!shown || (item.photos.length > 0 && item.price > 0);
		return {
			...lender,
			listings: listings.map((item) =>
				item.id === id && canShow(item) ? { ...item, isPrivate: !shown } : item,
			),
		};
	}
	if (action.type === "showPackage" && shop) {
		const { name, shown } = action;
		const others = shop.privatePackages.filter((item) => item !== name);
		const privatePackages = shown ? others : [...others, name];
		return { ...lender, shop: { ...shop, privatePackages } };
	}
	if (action.type === "closeDay" && shop) {
		const { date, closed } = action;
		const others = shop.closedDays.filter((day) => day !== date);
		const closedDays = closed ? [...others, date] : others;
		return { ...lender, shop: { ...shop, closedDays } };
	}
	if (action.type === "removeMember") {
		const members = lender.members?.filter(
			({ email }) => email !== action.email,
		);
		return { ...lender, members };
	}
	const changeLead = (edit: (lead: Lead) => Lead) => ({
		...lender,
		leads: leads.map((lead) =>
			"ref" in action && lead.ref === action.ref ? edit(lead) : lead,
		),
	});
	if (action.type === "lead") {
		return changeLead((lead) => leadAfter(lead, action.change));
	}
	if (action.type === "addPayment") {
		const payment = { ...action.payment, id: Date.now(), addedBy: "" };
		return changeLead((lead) => ({
			...lead,
			payments: [...lead.payments, payment],
		}));
	}
	if (action.type === "removePayment") {
		return changeLead((lead) => ({
			...lead,
			payments: lead.payments.filter(({ id }) => id !== action.id),
		}));
	}
	if (action.type === "move") {
		return changeLead((lead) => moved(lead, action, today));
	}
	return lender;
}

function bookingAfter(booking: Booking, action: Action): Booking {
	if (action.type === "cancelEnquiry") {
		return { ...booking, status: "Cancelled", hold: undefined };
	}
	if (action.type === "answer") return { ...booking, question: undefined };
	return booking;
}

export function withGuess(account: AccountData, action: Action): AccountData {
	const { alerts, bookings, lender } = account;
	if (action.type === "alert") {
		const { type, ...alert } = action;
		return { ...account, alerts: [...alerts, alert] };
	}
	if (action.type === "alertOff") {
		return {
			...account,
			alerts: alerts.filter(
				({ listingId, size, date, days }) =>
					listingId !== action.listingId ||
					size !== action.size ||
					date !== action.date ||
					days !== action.days,
			),
		};
	}
	return {
		...account,
		bookings:
			"ref" in action
				? bookings.map((booking) =>
						booking.ref === action.ref
							? bookingAfter(booking, action)
							: booking,
					)
				: bookings,
		lender: lender && lenderAfter(lender, action, dateOf(account.now)),
	};
}
