import { type Db, Op } from "@sohala/db";
import { addDays, indiaDay } from "./availability";
import { findShownItems } from "./catalog";
import { isFree } from "./hold";
import { notifyUsers } from "./notify";

export async function expireEnquiries(db: Db) {
	const [, expired] = await db.Lead.update(
		{ status: "expired" },
		{
			where: { status: "waiting", replyBy: { [Op.lte]: new Date() } },
			returning: true,
		},
	);
	for (const { customerId, ref, eventDate } of expired) {
		await notifyUsers(db, [customerId as string], {
			type: "enquiry_expired",
			body: `No answer in 24 hours, so your enquiry expired: ${ref}, ${eventDate}`,
			link: `lead/${ref}`,
			values: { ref, date: eventDate },
		});
	}
}

export async function alertFreed(db: Db) {
	const waiting = await db.NotifyRequest.findAll({
		where: { alertedAt: null, eventDate: { [Op.gte]: indiaDay() } },
		order: [["eventDate", "ASC"]],
		limit: 100,
	});
	if (waiting.length === 0) return;
	const listings = await findShownItems(db, [
		...new Set(waiting.map(({ listingId }) => listingId)),
	]);
	for (const request of waiting) {
		const { listingId, listingSizeId, eventDate, days } = request;
		const listing = listings.find(({ id }) => id === listingId);
		const size = listing?.sizes?.find(({ id }) => id === listingSizeId);
		const to = addDays(eventDate, days - 1);
		if (!listing || !size || !(await isFree(db, size, eventDate, { to }))) {
			continue;
		}
		await request.update({ alertedAt: new Date() });
		await notifyUsers(db, [request.userId], {
			type: "piece_free",
			body: `${listing.name} is free now for ${eventDate}`,
			link: `listing/${listingId}`,
			values: { name: listing.name, date: eventDate },
		});
	}
}
