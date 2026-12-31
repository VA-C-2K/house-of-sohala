import type { Db, ListingSize } from "@sohala/db";
import { tapHold } from "@sohala/shared";
import { addDays, indiaDay, takenDays } from "./availability";

const hour = 60 * 60 * 1000;

export function tapHoldUntil(now = new Date()) {
	const indiaHour = new Date(now.getTime() + 5.5 * hour).getUTCHours();
	if (indiaHour < tapHold.nightFrom && indiaHour >= tapHold.nightTo) {
		return new Date(now.getTime() + tapHold.hours * hour);
	}
	const today = indiaDay(now);
	const day = indiaHour >= tapHold.nightFrom ? addDays(today, 1) : today;
	return new Date(`${day}T${tapHold.until}:00:00+05:30`);
}

export async function isFree(
	db: Db,
	{ id, pieces, isAvailable }: ListingSize,
	from: string,
	{
		wanted = 1,
		...options
	}: Parameters<typeof takenDays>[3] & { wanted?: number },
) {
	const taken = (await takenDays(db, [id], from, options)).get(id);
	return (
		isAvailable && pieces - Math.max(0, ...(taken?.values() ?? [])) >= wanted
	);
}
