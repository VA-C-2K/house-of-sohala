import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(path, "utf8");
const constants = "../../packages/shared/src/constants";
const numbers = {
	maxBookingDays: read(`${constants}/booking.ts`).match(
		/maxBookingDays = (\d+)/,
	)[1],
	"basicLimits.items": read(`${constants}/lender.ts`).match(
		/basicLimits = \{ items: (\d+)/,
	)[1],
};

const phrasesSource = read("src/lib/phrases.ts").replace(
	"export const phrases: Record<string, { mr: string; hi: string }> =",
	"export default",
);
const phrases = (
	await import(
		`data:text/javascript;base64,${Buffer.from(phrasesSource).toString("base64")}`
	)
).default;

const problems = [];
const need = (text, where) => {
	const found = phrases[text];
	const lacks = [];
	if (!found?.mr?.trim()) lacks.push("Marathi");
	if (!found?.hi?.trim()) lacks.push("Hindi");
	if (lacks.length)
		problems.push(`${where}: "${text}" has no ${lacks.join(" and ")}`);
};

const walk = (dir) =>
	readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
		const path = join(dir, item.name);
		if (item.isDirectory()) return walk(path);
		return /\.tsx?$/.test(item.name) && !item.name.startsWith("phrases")
			? [path]
			: [];
	});

for (const file of walk("src")) {
	const source = read(file);
	for (const call of source.matchAll(
		/\bsay\(\s*(?:lang,\s*)?("(?:[^"\\\n]|\\.)*")/g,
	)) {
		const line = source.slice(0, call.index).split("\n").length;
		need(JSON.parse(call[1]), `${file}:${line}`);
	}
}

for (const title of read("src/lib/notice-titles.ts").matchAll(
	/: ("(?:[^"\\\n]|\\.)*"),$/gm,
)) {
	need(JSON.parse(title[1]), "notice-titles.ts");
}

const errors = read(`${constants}/errors.ts`);
const list = errors.slice(
	errors.indexOf("apiErrors = {"),
	errors.indexOf("} as const"),
);
for (const item of list.matchAll(
	/^\t(\w+): ("(?:[^"\\\n]|\\.)*"|`[^`]*`),/gm,
)) {
	const raw = item[2];
	const text = raw.startsWith("`")
		? raw.slice(1, -1).replace(/\$\{([\w.]+)\}/g, (_, name) => numbers[name])
		: JSON.parse(raw);
	need(text, `errors.ts ${item[1]}`);
}

if (problems.length) {
	console.error(`Missing Marathi or Hindi (${problems.length}):`);
	for (const line of problems) console.error(`  ${line}`);
	process.exit(1);
}
console.log("Phrases ok");
