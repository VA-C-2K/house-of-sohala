import { z } from "zod";
import {
	itemActions,
	leadActions,
	maxBookingDays,
	maxCartItems,
	maxCustomerDays,
	paymentKinds,
	paymentMethods,
	tapChannels,
} from "../constants/booking";
import { idSchema } from "./lender";
import { phoneSchema } from "./user";

const time = z.iso.time({ precision: -1 });
const size = z.string().trim().max(20);
const event = {
	date: z.iso.date(),
	time: time.optional(),
	days: z.number().int().min(1).max(maxCustomerDays).default(1),
};
const item = z.object({ listingId: idSchema, size: size.optional() });

export const contactSchema = z.object({
	...event,
	channel: z.enum(tapChannels),
	lenderId: idSchema,
	listingId: idSchema.optional(),
	size: size.optional(),
});

export const enquirySchema = z.object({
	...event,
	items: z.array(item).min(1).max(maxCartItems),
});

const jobList = z
	.array(
		z
			.object({
				date: z.iso.date(),
				start: time,
				end: time,
				place: z.string().trim().max(200).default(""),
				teamId: idSchema,
			})
			.refine(
				({ start, end }) => end !== start,
				"A job must start and end at different times",
			),
	)
	.max(10);
const jobs = jobList.default([]);

export const jobsSchema = z.object({ jobs: jobList.min(1) });

export const leadActionSchema = z.object({
	action: z.enum(leadActions),
	jobs,
});

const amount = z.number().int().positive().max(10_000_000);

export const bookingSchema = z.object({
	amount,
	items: z.array(item).max(maxCartItems).default([]),
	outOn: z.iso.date().optional(),
	backOn: z.iso.date().optional(),
	jobs,
});

const note = z.string().trim().max(300).optional();

export const shopBookingSchema = z.object({
	name: z.string().trim().min(1).max(80),
	phone: phoneSchema,
	amount: amount.nullable().default(null),
	date: z.iso.date(),
	days: z.number().int().min(1).max(maxBookingDays).default(1),
	outOn: z.iso.date().optional(),
	backOn: z.iso.date().optional(),
	items: z.array(item).max(maxCartItems).default([]),
	jobs,
});

export const importSchema = z.object({
	rows: z.array(z.record(z.string(), z.unknown())).min(1).max(50),
	save: z.boolean().default(false),
});

export const alertSchema = z.object({
	listingId: idSchema,
	size: size.optional(),
	date: event.date,
	days: event.days,
});

export const itemMoveSchema = z.object({ action: z.enum(itemActions) });

export const paymentSchema = z.object({
	kind: z.enum(paymentKinds),
	amount,
	method: z.enum(paymentMethods),
	date: z.iso.date(),
	note,
});

export const closedDaySchema = z.object({
	date: z.iso.date(),
	closed: z.boolean(),
});

export const registerSchema = z.object({
	from: z.iso.date().optional(),
	to: z.iso.date().optional(),
});

export const dateChangeSchema = z.object({
	date: z.iso.date(),
	time: time.optional(),
});

export const dateChangeReplySchema = z.object({ accept: z.boolean() });

export const cancelSchema = z.object({
	reason: z.string().trim().min(1).max(80),
	note,
});

export const cancelConfirmSchema = z.object({ confirms: z.boolean() });

export const cancelDecisionSchema = z.object({ approve: z.boolean(), note });

export const answerSchema = z
	.object({
		booked: z.boolean(),
		rating: z.number().int().min(1).max(5).optional(),
		comment: note,
	})
	.refine(
		({ booked, rating, comment }) =>
			(rating === undefined || booked) && (!comment || rating !== undefined),
		"A review needs a booking and a rating",
	);

export const disputeSchema = z.object({ booked: z.boolean() });

export const cleaningSchema = z.object({ mark: z.boolean() });
