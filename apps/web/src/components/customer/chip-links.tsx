import { Link } from "react-router";
import { type Lang, localePath } from "~/lib/i18n";

type ChipLinksProps = {
	chips: { name: string; path: string; active: boolean }[];
	lang: Lang;
};

export function ChipLinks({ chips, lang }: ChipLinksProps) {
	return chips.map((chip) => (
		<Link
			key={chip.path}
			to={localePath(lang, chip.path)}
			preventScrollReset
			aria-current={chip.active ? "page" : undefined}
			className="press flex min-h-12 shrink-0 items-center rounded-full bg-surface px-4 text-sm ring-1 ring-line aria-[current=page]:bg-selected aria-[current=page]:font-bold aria-[current=page]:ring-text"
		>
			{chip.name}
		</Link>
	));
}
