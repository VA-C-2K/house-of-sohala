import { useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { type Lang, localePath } from "~/lib/i18n";
import { outfitPath, shopPath } from "~/lib/paths";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Role } from "~/store/types";
import { tabsFor } from "./navigation";

type CommandMenuProps = { lang: Lang; area: Role; onClose: () => void };

export function CommandMenu({ lang, area, onClose }: CommandMenuProps) {
	const { state, say } = useStore();
	const navigate = useNavigate();
	const [query, setQuery] = useState("");
	const words = query.trim().toLowerCase();

	const pages = tabsFor(area).map((tab) => ({
		icon: tab.icon,
		name: say(tab.name),
		to: tab.path,
	}));
	const items =
		words && area === "customer"
			? [
					...state.listings
						.filter(({ category }) => !isService(category))
						.map((listing) => ({
							icon: "tag",
							name: listing.name,
							to: outfitPath(listing),
						})),
					...state.lenders.map((lender) => ({
						icon: "store",
						name: lender.name,
						to: shopPath(lender),
					})),
				]
			: [];
	const found = [...pages, ...items]
		.filter(({ name }) => name.toLowerCase().includes(words))
		.slice(0, 8);

	function open(to: string) {
		onClose();
		navigate(localePath(lang, to));
	}

	return (
		<Sheet title={say("Search or go to")} onClose={onClose}>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					if (found[0]) open(found[0].to);
				}}
			>
				<input
					type="search"
					data-focus
					aria-label={say("Search or go to")}
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					className="field"
				/>
			</form>
			<ul>
				{found.map(({ icon, name, to }) => (
					<li key={to}>
						<button
							type="button"
							onClick={() => open(to)}
							className="press flex min-h-12 w-full cursor-pointer items-center gap-4 rounded-lg px-2 text-start"
						>
							<Icon name={icon} />
							{name}
						</button>
					</li>
				))}
				{found.length === 0 && (
					<li className="text-muted">{say("Nothing found.")}</li>
				)}
			</ul>
		</Sheet>
	);
}
