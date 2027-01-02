const fieldNames: Record<string, string> = {
	name: "the name",
	code: "the item code",
	category: "the category",
	type: "the type",
	kind: "the type",
	person: "the For column",
	sizes: "the sizes",
	size: "the size",
	pieces: "the number of pieces",
	price: "the price",
	deposit: "the deposit",
	colour: "the colour",
	note: "the details",
	included: "the details",
	phone: "the phone number",
	amount: "the amount",
	advance: "the advance",
	date: "the date",
	out: "the pickup date",
	back: "the return date",
	start: "the start time",
	end: "the end time",
	place: "the place",
	days: "the number of days",
	items: "the item",
	jobs: "the job",
	team: "the team",
};

function fieldOf(path: string) {
	const words = path.match(/[A-Za-z]+/g) ?? [];
	const last = words.at(-1) ?? "";
	return fieldNames[last] ?? "a value";
}

function numberText(value: string) {
	return Number(value).toLocaleString("en-IN");
}

function sentence(message: string, field: string) {
	const most = message.match(/<=\s*(\d+)/)?.[1];
	const least = message.match(/>=\s*(\d+)/)?.[1];
	if (/expected string to have <=/.test(message)) {
		return `${field} is too long (most ${most} letters)`;
	}
	if (/expected array to have <=/.test(message)) {
		return `${field} has too many entries (most ${most})`;
	}
	if (/Too big/.test(message)) {
		return `${field} is too high${most ? ` (most ${numberText(most)})` : ""}`;
	}
	if (/expected string to have >=1/.test(message)) return `${field} is missing`;
	if (/expected number to be >0/.test(message)) {
		return `${field} must be more than zero`;
	}
	if (/Too small/.test(message)) {
		return `${field} is too low${least ? ` (least ${numberText(least)})` : ""}`;
	}
	if (/received (undefined|null)|Required/.test(message)) {
		return `${field} is missing`;
	}
	if (/expected number/.test(message)) return `${field} must be a number`;
	if (/Invalid (ISO )?(date|time)/.test(message)) {
		return `${field} is not a valid date or time`;
	}
	if (/Invalid option|expected one of/.test(message)) {
		return `${field} is not one of the allowed choices`;
	}
	return `${field} is not valid`;
}

export function plainProblem(code: string, message: string) {
	if (code !== "invalid" || !message.includes("✖")) {
		return message.replace(/[.\s]+$/, "");
	}
	const found = message
		.split("✖")
		.slice(1)
		.map((part) => {
			const [first = "", second = ""] = part.trim().split("\n");
			return sentence(first, fieldOf(second.replace(/^[\s→]*at\s*/, "")));
		});
	const unique = [...new Set(found)];
	return unique
		.map((text) => text.charAt(0).toUpperCase() + text.slice(1))
		.join(". ");
}
