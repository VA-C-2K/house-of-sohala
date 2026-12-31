import { z } from "zod";
import { maxCustomerDays } from "../constants/booking";
import { idSchema } from "./lender";

export const availabilitySchema = z.object({
	listingIds: z.preprocess(
		(ids) => String(ids ?? "").split(","),
		z.array(idSchema).min(1).max(50),
	),
	date: z.iso.date(),
	days: z.coerce.number().int().min(1).max(maxCustomerDays),
});

export const artistAvailabilitySchema = z.object({
	date: z.iso.date(),
	time: z.iso.time({ precision: -1 }),
});
