import { z } from "zod";
import {
	leadActions,
	maxCartItems,
	maxCustomerDays,
	tapChannels,
} from "../constants/booking";
import { idSchema } from "./lender";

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

const jobs = z
	.array(
		z
			.object({
				date: z.iso.date(),
				start: time,
				end: time,
				place: z.string().trim().min(1).max(200),
				teamId: idSchema,
			})
			.refine(
				({ start, end }) => end > start,
				"A job must end after it starts",
			),
	)
	.max(10)
	.default([]);

export const leadActionSchema = z.object({
	action: z.enum(leadActions),
	jobs,
});

export const bookingSchema = z.object({
	amount: z.number().int().positive().max(10_000_000),
	items: z.array(item).max(maxCartItems).default([]),
	outOn: z.iso.date().optional(),
	backOn: z.iso.date().optional(),
	jobs,
});

const note = z.string().trim().max(300).optional();

export const dateChangeSchema = z.object({ date: z.iso.date() });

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
