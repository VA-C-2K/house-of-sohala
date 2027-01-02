import { useId, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Photo } from "~/components/common/photo";
import { Icon } from "~/components/ui/icon";
import type { Lender, Listing } from "~/lib/catalog";
import { categoriesOf, isFor, serves } from "~/lib/categories";
import { type Lang, localePath, say, t } from "~/lib/i18n";
import { outfitPath, shopPath } from "~/lib/paths";
import { usePreferences } from "~/lib/preferences";

const categoryIcons = {
	clothes: { her: "lehenga", him: "shirt" },
	jewellery: { her: "gem", him: "gem" },
	feta: { her: "crown", him: "crown" },
	makeup: { her: "makeup", him: "makeup" },
};

type SearchBoxProps = {
	lang: Lang;
	outfits: Listing[];
	lenders: Lender[];
	value?: string;
};

export function SearchBox({
	lang,
	outfits,
	lenders,
	value = "",
}: SearchBoxProps) {
	const { person } = usePreferences();
	const navigate = useNavigate();
	const listId = useId();
	const [query, setQuery] = useState(value);
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	const text = t(lang);
	const words = query.trim().toLowerCase();
	const allResults = `/search?q=${encodeURIComponent(query.trim())}`;

	const options = [
		...outfits
			.filter((outfit) => isFor(outfit, person))
			.map((outfit) => ({
				icon: categoryIcons[outfit.category][person],
				photo: outfit.photos[0],
				name: outfit.name,
				side: outfit.lender.name,
				to: outfitPath(outfit),
			})),
		...lenders
			.filter((lender) => serves(lender, person))
			.map((lender) => ({
				icon: "store",
				photo: lender.photos[0] ?? lender.cover,
				name: lender.name,
				side: categoriesOf(lender)
					.map((name) => text[name])
					.join(", "),
				to: shopPath(lender),
			})),
	]
		.filter(({ name, side }) => `${name} ${side}`.toLowerCase().includes(words))
		.slice(0, 6);

	function go(to: string) {
		setOpen(false);
		navigate(localePath(lang, to));
	}

	function onKeyDown(event: React.KeyboardEvent) {
		if (event.key === "Escape") setOpen(false);
		if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
		event.preventDefault();
		setOpen(true);
		const move = event.key === "ArrowDown" ? 1 : -1;
		setActive((active + move + options.length + 1) % (options.length + 1));
	}

	return (
		<search>
			<form
				className="relative"
				onSubmit={(event) => {
					event.preventDefault();
					go(options[active]?.to ?? allResults);
				}}
				onBlur={(event) => {
					if (!event.currentTarget.contains(event.relatedTarget))
						setOpen(false);
				}}
			>
				<div className="flex min-h-12 items-center gap-2 rounded-xl bg-surface ps-4 ring-1 ring-edge focus-within:ring-2 focus-within:ring-text">
					<Icon name="search" />
					<input
						type="text"
						inputMode="search"
						enterKeyHint="search"
						autoComplete="off"
						role="combobox"
						aria-label={text.search}
						aria-expanded={open}
						aria-controls={listId}
						aria-activedescendant={
							active >= 0 ? `${listId}-${active}` : undefined
						}
						placeholder={text.searchHint[person]}
						value={query}
						onChange={(event) => {
							setQuery(event.target.value);
							setActive(-1);
							setOpen(true);
						}}
						onFocus={() => setOpen(true)}
						onKeyDown={onKeyDown}
						className="min-h-12 min-w-0 grow bg-transparent focus-visible:outline-none placeholder:text-muted"
					/>
					{query && (
						<button
							type="button"
							aria-label={say(lang, "Clear")}
							onClick={() => setQuery("")}
							className="press grid size-12 cursor-pointer place-items-center"
						>
							<Icon name="close" />
						</button>
					)}
				</div>
				{open && (options.length > 0 || words) && (
					<div
						id={listId}
						role="listbox"
						aria-label={text.search}
						className="absolute inset-x-0 top-full mt-2 z-20 rounded-xl bg-menu p-2 shadow-soft ring-1 ring-line"
					>
						{options.map((option, index) => (
							<Link
								key={option.to}
								id={`${listId}-${index}`}
								role="option"
								aria-selected={index === active}
								tabIndex={-1}
								to={localePath(lang, option.to)}
								onClick={() => setOpen(false)}
								className="press flex min-h-14 items-center gap-4 rounded-lg px-2 py-1 text-sm hover:bg-selected aria-selected:bg-selected"
							>
								{option.photo ? (
									<Photo shape="mini" src={option.photo} />
								) : (
									<Icon name={option.icon} />
								)}
								<span className="min-w-0 grow">
									<span className="block">
										<Match text={option.name} part={words} />
									</span>
									<span className="block text-muted">{option.side}</span>
								</span>
							</Link>
						))}
						{words && (
							<Link
								id={`${listId}-${options.length}`}
								role="option"
								aria-selected={active === options.length}
								tabIndex={-1}
								to={localePath(lang, allResults)}
								onClick={() => setOpen(false)}
								className="press flex min-h-12 items-center gap-4 rounded-lg px-2 text-sm hover:bg-selected aria-selected:bg-selected"
							>
								<Icon name="search" />
								{say(lang, "See all results for “{query}”", { query })}
							</Link>
						)}
					</div>
				)}
			</form>
		</search>
	);
}

function Match({ text, part }: { text: string; part: string }) {
	const start = text.toLowerCase().indexOf(part);
	if (!part || start < 0) return text;
	const end = start + part.length;
	return (
		<>
			{text.slice(0, start)}
			<b>{text.slice(start, end)}</b>
			{text.slice(end)}
		</>
	);
}
