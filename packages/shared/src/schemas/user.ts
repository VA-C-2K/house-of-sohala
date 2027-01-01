import { z } from "zod";
import { maxCartItems } from "../constants/booking";
import { idSchema } from "./lender";

export const tokenClaimsSchema = z.object({
	sub: z.uuid(),
	email: z.string().toLowerCase(),
	app_metadata: z.object({ provider: z.literal("google") }),
	user_metadata: z.object({ full_name: z.string().optional() }).optional(),
});

export const phoneSchema = z.string().regex(/^\+?\d{10,15}$/);

export const profileUpdateSchema = z
	.object({
		phone: phoneSchema,
		cart: z
			.array(
				z.object({
					listingId: idSchema,
					size: z.string().max(20).optional(),
				}),
			)
			.max(maxCartItems),
	})
	.partial()
	.refine((body) => Object.keys(body).length > 0);
