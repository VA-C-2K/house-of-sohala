import { type Db, Op } from "@sohala/db";
import { appChannels, type MonthResult } from "@sohala/shared";
import { addDays, indiaDay } from "./availability";
import { addMonths } from "./plan";

export async function addView(
	{ DailyCount }: Db,
	lenderId: number,
	listingId: number | null,
) {
	const where = {
		day: indiaDay(),
		metric: "view" as const,
		lenderId,
		listingId,
		term: "",
	};
	await DailyCount.bulkCreate([{ ...where, total: 0 }], {
		ignoreDuplicates: true,
	});
	await DailyCount.increment("total", { where });
}

export async function findResult(
	{ DailyCount, Lead }: Db,
	lenderId: number,
	month: string,
): Promise<MonthResult> {
	const first = `${month}-01`;
	const next = addMonths(first, 1);
	const inMonth = {
		[Op.gte]: new Date(`${first}T00:00:00+05:30`),
		[Op.lt]: new Date(`${next}T00:00:00+05:30`),
	};
	const app = { lenderId, channel: [...appChannels] };
	const booked = {
		...app,
		bookedAt: inMonth,
		status: { [Op.ne]: "cancelled" as const },
	};
	const views = await DailyCount.sum("total", {
		where: {
			lenderId,
			metric: "view",
			day: { [Op.between]: [first, addDays(next, -1)] },
		},
	});
	const contacts = await Lead.count({ where: { ...app, createdAt: inMonth } });
	const bookings = await Lead.count({ where: booked });
	const value = await Lead.sum("amount", { where: booked });
	return {
		month,
		views: views || 0,
		contacts,
		bookings,
		value: value || 0,
	};
}
