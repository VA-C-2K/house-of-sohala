import { z } from "zod";
import { lenderKinds } from "../constants/lender";

export const idSchema = z.coerce.number().int().positive().max(2147483647);
export const photoKeySchema = z.string().regex(/^\d+\/[0-9a-f-]{36}$/);

const phone = z.string().regex(/^\d{10}$/, "Enter 10 digits");
const shortText = z.string().trim().min(1).max(80);
const count = z.number().int().min(0).max(999).nullable();

const teamSchema = z.object({
	id: z.number().int().min(1).max(32767),
	name: z.string().trim().max(40),
	active: z.boolean(),
});

const profileSchema = z
	.object({
		instagram: z.string().regex(/^[\w.]{0,30}$/),
		showInstagram: z.boolean(),
		mapsLink: z
			.string()
			.max(500)
			.regex(
				/^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|maps\.google\.(com|co\.in)[/?]|(www\.)?google\.(com|co\.in)\/maps[/?])/,
				"Paste a Google Maps link",
			)
			.or(z.literal("")),
		hours: z.string().trim().max(100),
		about: z.string().trim().max(300),
		years: count,
		team: count,
		travelKm: count,
		photos: z.array(photoKeySchema).max(12),
	})
	.partial();

const lenderFields = z
	.object({
		name: shortText,
		area: shortText,
		address: z.string().trim().max(200),
		phone,
		whatsapp: phone,
		lat: z.number().min(-90).max(90).nullable(),
		lng: z.number().min(-180).max(180).nullable(),
		styles: z.array(shortText).max(10),
		teams: z
			.array(teamSchema)
			.max(50)
			.refine(
				(teams) => new Set(teams.map(({ id }) => id)).size === teams.length,
				"Team ids must differ",
			),
		profile: profileSchema,
		coverPhotoKey: photoKeySchema.nullable(),
	})
	.partial();

const hasBothOrNeither = ({
	lat,
	lng,
}: {
	lat?: number | null;
	lng?: number | null;
}) => typeof lat === typeof lng;

export const lenderCreateSchema = lenderFields
	.omit({ coverPhotoKey: true })
	.required({ name: true, area: true, phone: true })
	.extend({
		kind: z.enum(lenderKinds),
		profile: profileSchema.omit({ photos: true }).optional(),
	})
	.refine(hasBothOrNeither, "Send both lat and lng");

export const lenderUpdateSchema = lenderFields.refine(
	hasBothOrNeither,
	"Send both lat and lng",
);

export const lenderReviewSchema = z.object({
	status: z.enum(["approved", "rejected"]),
});
