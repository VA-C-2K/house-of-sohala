import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [action, where = "--remote"] = process.argv.slice(2);
if (
	!["upload", "remove"].includes(action) ||
	!["--remote", "--local"].includes(where)
) {
	console.error(
		"Use: node packages/db/dummy/photos.mjs upload|remove [--local]",
	);
	process.exit(1);
}

const here = import.meta.dirname;
const api = join(here, "../../../apps/api");
const wrangler = join(api, "node_modules/wrangler/bin/wrangler.js");
const files = readdirSync(join(here, "photos")).sort();
const keys = new Set(
	readFileSync(join(here, "add.sql"), "utf8").match(
		/(\d+|proof)\/dddddddd-0000-4000-8000-\d{12}/g,
	),
);

for (const key of keys) {
	const file = join(here, "photos", files[Number(key.slice(-12))]);
	const change =
		action === "upload"
			? ["put", `--file=${file}`, "--content-type=image/webp"]
			: ["delete"];
	const [verb, ...options] = change;
	execFileSync(
		process.execPath,
		[
			wrangler,
			"r2",
			"object",
			verb,
			`house-of-sohala-photos/${key}`,
			...options,
			where,
		],
		{ cwd: api, stdio: "inherit" },
	);
}
console.log(`${keys.size} photos: ${action} done`);
