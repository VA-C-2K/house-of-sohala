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

export function photoType(bytes: Uint8Array) {
	return signatures.find(({ parts }) =>
		parts.every(([start, text]) =>
			[...text].every(
				(char, index) => bytes[start + index] === char.charCodeAt(0),
			),
		),
	)?.type;
}
