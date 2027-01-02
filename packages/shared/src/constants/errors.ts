import { maxBookingDays } from "./booking";
import { basicLimits } from "./lender";

export const apiErrors = {
	sign_in_again: "Sign in again",
	google_only: "Sign in with Google",
	not_allowed: "Not allowed",
	too_many_requests: "Too many requests, wait a minute",
	ask_limit: "Reet can answer 5 questions a minute, try again shortly",
	request_too_large: "Request is too large",
	server_error: "Something went wrong",
	invalid: "Check the details",

	not_found: "Not found",
	business_not_found: "Business not found",
	shop_not_found: "Shop not found",
	artist_not_found: "Artist not found",
	item_not_found: "Item not found",
	enquiry_not_found: "Enquiry not found",

	photo_missing: "Send a photo file",
	photo_too_large: "Photo is too large",
	photo_type: "Send a webp, jpeg or png photo",
	photo_pending_limit: "Add more photos after approval",
	photo_daily_limit: "Daily photo limit reached, try again tomorrow",
	photo_in_use: "Remove the photo from the item or profile first",
	photo_not_found: "Photo not found",

	business_limit: "Business limit reached",
	keep_teams: "Switch a team off, do not remove it",
	profile_invalid: "Check the phone number or cart",
	approve_or_reject: "Approve, or reject with a reason",
	nothing_to_check: "Nothing to check",
	no_proof: "No proof",
	proof_invalid: "Send a small photo as proof",

	send_item: "Send the item",
	wrong_kind: "This business cannot list that",
	plan_item_limit: `The Basic plan allows ${basicLimits.items} items`,
	pieces_in_use: "That many pieces are already booked or held",
	code_taken: "Another item has this code",
	size_in_use: "This size has bookings or enquiries",
	item_in_use: "This item has bookings or enquiries, so it can only be hidden",

	past_date: "Pick a date from today",
	phone_required: "Add your phone number first",
	size_missing: "This item does not have that size",
	time_required: "Pick a time",
	choose_item: "Choose the item",
	choose_size: "Choose the size",
	choose_team: "Choose one of your teams",
	job_required: "Add the job time and team",
	no_piece: "No piece is free for these days",
	back_before_out: "The return date is before the pickup date",
	booking_too_long: `A booking can be up to ${maxBookingDays} days`,
	range_too_long: `Ask for up to ${maxBookingDays} days`,

	cannot_accept: "This enquiry can no longer be accepted",
	cannot_decline: "This enquiry can no longer be declined",
	cannot_mark_booked: "This lead cannot be marked booked",
	cannot_mark_not_booked: "This lead cannot be marked not booked",
	nothing_held: "Nothing is held",
	enquiry_cancel_only: "Only an accepted enquiry can be cancelled here",

	date_passed: "The date has passed",
	new_date_passed: "That date has passed",
	same_date: "That is the current date",
	artist_busy: "The artist is not free then",
	date_change_unconfirmed: "Only a confirmed booking can change its date",
	cancel_unconfirmed: "Only a confirmed booking can be cancelled",
	cleaning_unconfirmed: "Only a confirmed booking can have a cleaning day",
	no_date_change: "There is no date change to answer",
	nothing_to_confirm: "There is nothing to confirm",

	cannot_answer: "You cannot answer for this one",
	answer_after_event: "You can answer after the event date",
	already_answered: "You have already answered",
	own_review: "You cannot review your own business",

	booking_cancelled: "This booking was cancelled",
	locked_after_out:
		"Items already went out, so only the return date and details can change",
	already_out: "The item has already gone out",
	no_out_items: "Only clothes and jewellery go out",
	out_unconfirmed: "Only a confirmed booking can send items out",
	already_marked_out: "Already marked out",
	not_out_yet: "Mark it out first",
	already_back: "Already marked back",
	nothing_to_undo: "There is nothing to undo",
	artists_only: "This is only for artists",
	jobs_locked: "Jobs can be changed only on an accepted or booked enquiry",

	fee_unpaid: "Pay the pending fee to make changes",
	plan_change_wait: "The plan cannot be changed again yet",

	piece_free: "This piece is free now, you can book it",
	alert_limit: "You have too many alerts waiting",

	plan_no_results: "Monthly results need the Full plan",

	like_limit: "You have saved too many",
	feedback_limit: "Try again tomorrow",
	feedback_hidden: "Your feedback here was removed",
	feedback_not_found: "Feedback not found",

	already_member: "This person already has a login",
	member_limit: "Staff login limit reached",
	plan_no_staff: "Staff logins need the Full plan",
	owner_stays: "An owner cannot be removed",
	owns_business:
		"You own a business. Ask us to close it, then delete your account",
	staff_member:
		"You are staff of a business. Ask the owner to remove you first",
	has_active_booking: "Finish or cancel your bookings first",
	admin_account: "An admin account cannot be deleted here",
	not_booked_yet: "Add money notes after the booking is confirmed",
	future_date: "The date cannot be in the future",
	deposit_returned_too_much: "That is more than the deposit held",
	payment_limit: "Too many money notes on this booking",
} as const;

export type ErrorCode = keyof typeof apiErrors;

export const apiError = (
	code: ErrorCode,
	message: string = apiErrors[code],
) => ({ code, message });
