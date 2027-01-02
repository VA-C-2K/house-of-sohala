import type { AppEnv } from "../types";

const signatures = [
	{ type: "image/jpeg", parts: [[0, "\xff\xd8\xff"]] },
	{ type: "image/png", parts: [[0, "\x89PNG\r\n\x1a\n"]] },
	{
		type: "image/webp",
		parts: [
			[0, "RIFF"],
			[8, "WEBP"],
		],
	},
] as const;

export async function countLastDay(
	photos: AppEnv["Bindings"]["PHOTOS"],
	prefix: string,
) {
	const since = Date.now() - 24 * 60 * 60 * 1000;
	let count = 0;
	let cursor: string | undefined;
	do {
		const page = await photos.list({ prefix, cursor });
		count += page.objects.filter(
			({ uploaded }) => uploaded.getTime() > since,
		).length;
		cursor = page.truncated ? page.cursor : undefined;
	} while (cursor);
	return count;
}

export function photoType(bytes: Uint8Array) {
	return signatures.find(({ parts }) =>
		parts.every(([start, text]) =>
			[...text].every(
				(char, index) => bytes[start + index] === char.charCodeAt(0),
			),
		),
	)?.type;
}
