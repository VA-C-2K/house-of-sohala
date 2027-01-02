import icons from "~/assets/icons.svg?no-inline";

const pointsAlongText = ["back", "next", "out"];

export function Icon({ name }: { name: string }) {
	return (
		<svg
			width={24}
			height={24}
			aria-hidden="true"
			className={`shrink-0 fill-none stroke-current stroke-[1.75] ${pointsAlongText.includes(name) ? "rtl:-scale-x-100" : ""}`}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<use href={`${icons}#${name}`} />
		</svg>
	);
}
