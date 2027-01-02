import { useEffect, useState } from "react";
import { Link } from "react-router";
import logo from "~/assets/logo.svg";
import { Icon } from "~/components/ui/icon";
import { type Lang, localePath, t } from "~/lib/i18n";
import { useMaybeStore } from "~/store/store";
import type { Role } from "~/store/types";
import { Bell } from "./bell";
import { CommandMenu } from "./command-menu";
import { CustomerBell } from "./customer-bell";

const homes: Record<Role, string> = {
	customer: "/",
	lender: "/lender",
	admin: "/admin",
};

type HeaderProps = { lang: Lang; area: Role };

export function Header({ lang, area }: HeaderProps) {
	const store = useMaybeStore();
	const shop = area === "lender" ? store?.state.lender?.shop : undefined;

	return (
		<header className="group/header sticky top-0 z-10 flex min-h-18 items-center justify-between gap-4 bg-header px-4 py-2 text-on-brand [--color-focus:var(--color-on-brand-active)] [@media(max-height:480px)]:static [view-transition-name:header] lg:min-h-16 lg:px-6">
			<div
				id="header-title"
				className="relative min-w-0 grow self-stretch overflow-clip"
			>
				<div className="relative flex h-full flex-col items-start justify-center gap-1 transition-all duration-200 ease-out group-has-data-[away=true]/header:invisible group-has-data-[away=true]/header:-translate-y-6 group-has-data-[away=true]/header:opacity-0 lg:flex-row lg:items-center lg:justify-start lg:gap-6">
					<Link
						to={localePath(lang, homes[area])}
						viewTransition
						className={`press relative after:absolute after:inset-x-0 after:-top-2.5 after:-bottom-2.5`}
					>
						{shop ? (
							<span className="block font-display text-lg leading-tight">
								{shop.name}
							</span>
						) : (
							<img
								src={logo}
								alt="House of Sohala"
								width={154}
								height={29}
								className="h-7 w-auto lg:h-9"
							/>
						)}
					</Link>
				</div>
			</div>
			<div className="-me-3 flex shrink-0 items-center lg:gap-2">
				{store && <CommandButton lang={lang} area={area} />}
				{store ? <Bell lang={lang} /> : <CustomerBell lang={lang} />}
			</div>
		</header>
	);
}

function CommandButton({ lang, area }: HeaderProps) {
	const [open, setOpen] = useState(false);

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			if (event.key.toLowerCase() !== "k") return;
			if (!event.ctrlKey && !event.metaKey) return;
			event.preventDefault();
			setOpen(true);
		}
		addEventListener("keydown", onKeyDown);
		return () => removeEventListener("keydown", onKeyDown);
	}, []);

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="press me-2 hidden h-10 w-64 cursor-pointer items-center gap-2 rounded-xl bg-on-brand/10 px-3 text-sm lg:flex"
			>
				<Icon name="search" />
				<span className="grow text-start">{t(lang).search}</span>
				<kbd className="rounded-sm bg-on-brand/15 px-2 py-0.5 font-sans text-sm">
					Ctrl K
				</kbd>
			</button>
			{open && (
				<CommandMenu lang={lang} area={area} onClose={() => setOpen(false)} />
			)}
		</>
	);
}
