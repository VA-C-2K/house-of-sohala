import { z } from "zod";
import { occasions } from "../constants/listing";
import { vendorCategories } from "../constants/vendor";
import { photoKeySchema } from "./lender";

const shortText = z.string().trim().min(1).max(80);
const amount = z.number().int().positive().max(10_000_000).nullable();

const sizeSchema = z.object({
	size: z.string().trim().max(20),
	pieces: z.number().int().min(1).max(20),
	isAvailable: z.boolean(),
});

export const listingSchema = z
	.object({
		name: shortText,
		category: z.enum(vendorCategories),
		person: z.enum(["her", "him", "both"]).nullable(),
		type: shortText.nullable(),
		colour: z.string().trim().max(40).nullable(),
		code: z
			.string()
			.trim()
			.max(30)
			.nullable()
			.transform((code) => code || null),
		isPrivate: z.boolean(),
		status: z.enum(["live", "paused"]),
		price: amount,
		worth: amount,
		deposit: z.number().int().min(0).max(10_000_000).nullable(),
		note: z.string().trim().max(500).nullable(),
		venue: z.enum(["venue", "studio", "both"]).nullable(),
		included: z.array(shortText).max(20),
		occasions: z.array(z.enum(occasions)).max(occasions.length),
		photos: z.array(photoKeySchema).max(12),
		sizes: z.array(sizeSchema).min(1).max(20),
	})
	.superRefine((item, context) => {
		const fail = (message: string) =>
			context.addIssue({ code: "custom", message });
		const isService = item.category === "feta" || item.category === "makeup";
		const names = item.sizes.map(({ size }) => size);
		const sizesFit =
			item.category === "clothes"
				? !names.includes("") && new Set(names).size === names.length
				: names.length === 1 && names[0] === "";

		if (!sizesFit) fail("Check the sizes");
		if (!isService && !item.type) fail("Choose a type");
		if (!item.isPrivate && (!item.price || !item.person)) {
			fail("Add the price and who it is for");
		}
		if (!item.isPrivate && !isService && item.photos.length === 0) {
			fail("Add a photo");
		}
	});
