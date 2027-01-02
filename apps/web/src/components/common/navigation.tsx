import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { Icon } from "~/components/ui/icon";
import { type Lang, localePath, say, t } from "~/lib/i18n";
import { usePreferences } from "~/lib/preferences";
import type { Role } from "~/store/types";

type Tab = {
	name: string;
	icon: string;
	path: string;
	pages?: string[];
	needsStore?: boolean;
};

const tabs: Record<Role, Tab[]> = {
	customer: [
		{ name: "Home", icon: "home", path: "/" },
		{ name: "Categories", icon: "grid", path: "/categories" },
		{
			name: "Account",
			icon: "account",
			path: "/account",
			pages: ["/bookings", "/sign-in", "/list-your-shop"],
		},
		{ name: "Cart", icon: "cart", path: "/cart" },
		{ name: "Ask Reet", icon: "ask", path: "/reet", needsStore: true },
	],
	lender: [
		{ name: "Today", icon: "home", path: "/lender" },
		{
			name: "Calendar",
			icon: "cal",
			path: "/lender/calendar",
			pages: ["/lender/bookings"],
		},
		{ name: "Add", icon: "add", path: "/lender/add" },
		{
			name: "Items",
			icon: "items",
			path: "/lender/listings",
			pages: ["/lender/listings"],
		},
		{
			name: "Business",
			icon: "store",
			path: "/lender/business",
			pages: [
				"/lender/numbers",
				"/lender/plan",
				"/lender/people",
				"/lender/excel",
				"/lender/profile",
				"/lender/reet",
			],
		},
	],
	admin: [
		{ name: "Overview", icon: "chart", path: "/admin" },
		{ name: "Review", icon: "shield", path: "/admin/review" },
		{ name: "Fees", icon: "tag", path: "/admin/fees" },
		{ name: "Ask Reet", icon: "ask", path: "/admin/reet", needsStore: true },
	],
};

export function areaFor(path: string): Role {
	if (path.startsWith("/lender")) return "lender";
	return path.startsWith("/admin") ? "admin" : "customer";
}

export function tabsFor(area: Role) {
	return tabs[area].filter((tab) => !tab.needsStore);
}

export function tabIndexFor(list: Tab[], path: string) {
	const exact = list.findIndex((tab) => tab.path === path);
	if (exact !== -1) return exact;
	const parent = list.findIndex((tab) =>
		tab.pages?.some((page) => path.startsWith(page)),
	);
	return parent === -1 ? 1 : parent;
}

type NavigationProps = { lang: Lang; area: Role; current: number };

export function Navigation({ lang, area, current }: NavigationProps) {
	const { menu, change } = usePreferences();
	const shown = tabsFor(area);
	const text = t(lang);
	const open = menu === "open";
	const navigate = useNavigate();

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			if (!event.altKey || event.ctrlKey || event.metaKey) return;
			const tab = shown[Number(event.code.replace("Digit", "")) - 1];
			if (!tab) return;
			event.preventDefault();
			navigate(localePath(lang, tab.path), { viewTransition: true });
		}
		addEventListener("keydown", onKeyDown);
		return () => removeEventListener("keydown", onKeyDown);
	}, [lang, navigate, shown]);

	const nameClass = open ? "sr-only lg:not-sr-only" : "sr-only";

	return (
		<nav
			aria-label={text.menu}
			style={{ "--slot": current }}
			className="fixed inset-x-4 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+var(--below,0px))] z-10 rounded-full bg-menu p-2 shadow-soft ring-1 ring-line [view-transition-name:menu] lg:sticky lg:inset-auto lg:top-16 lg:flex lg:h-[calc(100svh-4rem)] lg:flex-col lg:justify-between lg:rounded-none lg:bg-page lg:py-4 lg:shadow-none"
		>
			<div className="relative grid auto-cols-fr grid-flow-col [--slot-x:100%] rtl:[--slot-x:-100%] lg:grid-flow-row lg:gap-2 lg:[--slot-x:0%] lg:[--slot-y:calc(100%+0.5rem)] lg:[--squash:0.76_1.4]">
				<span
					style={{ "--tabs": shown.length }}
					className="slide-pill absolute top-0 start-0 h-12 w-[calc(100%/var(--tabs))] lg:w-full"
				>
					<span
						key={current}
						className="pill-shape block h-full rounded-full bg-pill lg:rounded-2xl"
					/>
				</span>
				{shown.map(({ name, icon, path }, index) => (
					<Link
						key={path}
						to={localePath(lang, path)}
						prefetch="viewport"
						viewTransition
						title={`${say(lang, name)} (Alt ${index + 1})`}
						aria-keyshortcuts={`Alt+${index + 1}`}
						aria-current={index === current ? "page" : undefined}
						className="press relative flex h-12 items-center justify-center gap-4 rounded-full px-4 text-muted aria-[current=page]:text-gold aria-[current=page]:[&_svg]:fill-gold/40 lg:justify-start lg:rounded-2xl"
					>
						<Icon name={icon} />
						<span className={`grow ${nameClass}`}>{say(lang, name)}</span>
						{open && (
							<kbd className="hidden rounded-sm bg-soft px-2 py-1 font-sans text-muted text-sm lg:block">
								Alt {index + 1}
							</kbd>
						)}
					</Link>
				))}
			</div>
			<button
				type="button"
				aria-expanded={open}
				title={open ? text.collapse : text.expand}
				onClick={() => change({ menu: open ? "closed" : "open" })}
				className="press hidden min-h-12 cursor-pointer items-center gap-4 rounded-2xl px-4 text-muted lg:flex"
			>
				<Icon name="panel" />
				<span className={nameClass}>{open ? text.collapse : text.expand}</span>
			</button>
		</nav>
	);
}
