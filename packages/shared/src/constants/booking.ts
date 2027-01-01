export const leadChannels = ["whatsapp", "call", "enquiry", "shop"] as const;

export const leadStatuses = [
	"new",
	"waiting",
	"accepted",
	"declined",
	"expired",
	"booked",
	"date_change_requested",
	"cancel_review",
	"completed",
	"not_booked",
	"cancelled",
] as const;

export const activeBookingStatuses = [
	"booked",
	"date_change_requested",
	"cancel_review",
] as const;

export const paymentKinds = [
	"advance",
	"rent",
	"deposit",
	"deposit_returned",
] as const;

export const paymentMethods = ["cash", "upi", "card", "bank", "other"] as const;

export const maxPayments = 50;

export const maxCustomerDays = 10;

export const tapChannels = ["whatsapp", "call"] as const;

export const appChannels = [...tapChannels, "enquiry"] as const;

export const itemActions = ["out", "back", "undo"] as const;

export const tapHold = {
	hours: 2,
	nightFrom: 21,
	nightTo: 9,
	until: 11,
} as const;

export const enquiryHoldHours = 24;

export const maxBookingDays = 90;

export const maxCartItems = 20;

export const leadActions = [
	"accept",
	"decline",
	"not_booked",
	"release",
] as const;

export const maxActiveHolds = 20;

export const maxAlerts = 20;

export const dateChangeReplyHours = 24;

export const answerableStatuses = [
	"new",
	"accepted",
	"booked",
	"completed",
	"not_booked",
] as const;
