import { z } from "zod";
import { likeKinds, maxLikes } from "../constants/social";
import { idSchema } from "./lender";

export const photoPathSchema = z
	.string()
	.regex(/^(\d+|feedback)\/[0-9a-f-]{36}$/);

export const likeSchema = z.object({
	kind: z.enum(likeKinds),
	id: idSchema,
});

export const mergeLikesSchema = z.object({
	likes: z.array(likeSchema).max(maxLikes),
});

export const feedbackSchema = likeSchema.extend({
	rating: z.coerce.number().int().min(1).max(5),
	comment: z.string().trim().max(300).optional(),
});

const pushHosts =
	/(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;

const endpoint = z.url({ protocol: /^https$/, hostname: pushHosts }).max(1000);

export const pushRemoveSchema = z.object({ endpoint });

export const pushSchema = z.object({
	endpoint,
	keys: z.object({
		p256dh: z.string().regex(/^[\w-]{87}=?$/),
		auth: z.string().regex(/^[\w-]{22}={0,2}$/),
	}),
});
