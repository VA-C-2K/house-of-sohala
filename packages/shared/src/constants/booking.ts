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

export const maxCustomerDays = 10;
