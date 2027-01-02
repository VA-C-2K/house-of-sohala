const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthNames = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];
const hour = 60 * 60 * 1000;
const indiaShift = 5.5 * hour;

function inIndia(time: number) {
	return new Date(time + indiaShift);
}

export function dateOf(time: number) {
	return inIndia(time).toISOString().slice(0, 10);
}

export function addDays(date: string, count: number) {
	const day = new Date(`${date}T00:00:00Z`);
	day.setUTCDate(day.getUTCDate() + count);
	return day.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string) {
	return Math.round((Date.parse(to) - Date.parse(from)) / (24 * hour));
}

export type Say = (
	text: string,
	values?: Record<string, string | number>,
) => string;

export function shortDate(date: string, say: Say) {
	const day = new Date(`${date}T00:00:00Z`);
	return `${say(dayNames[day.getUTCDay()])} ${day.getUTCDate()} ${say(monthNames[day.getUTCMonth()])}`;
}

export function rangeText(date: string, days: number, say: Say) {
	const first = shortDate(date, say);
	return days === 1
		? first
		: `${first} – ${shortDate(addDays(date, days - 1), say)}`;
}

export function longDate(date: string, say: Say) {
	return `${shortDate(date, say)} ${date.slice(0, 4)}`;
}

export function monthTitle(month: string, say: Say) {
	return `${say(monthNames[Number(month.slice(5, 7)) - 1])} ${month.slice(0, 4)}`;
}

export function hourText(time: string) {
	const hours = Number(time.slice(0, 2));
	return `${hours % 12 || 12}:${time.slice(3, 5)} ${hours < 12 ? "am" : "pm"}`;
}

export function clock(time: number, say: Say) {
	const day = inIndia(time);
	const hours = day.toISOString().slice(11, 16);
	return `${shortDate(dateOf(time), say)}, ${hourText(hours)}`;
}
