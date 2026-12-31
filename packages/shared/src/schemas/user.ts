import { z } from "zod";

export const tokenClaimsSchema = z.object({
	sub: z.uuid(),
	email: z.string().toLowerCase(),
	app_metadata: z.object({ provider: z.literal("google") }),
	user_metadata: z.object({ full_name: z.string().optional() }).optional(),
});

export const profileUpdateSchema = z.object({
	phone: z.string().regex(/^\+?\d{10,15}$/),
});
