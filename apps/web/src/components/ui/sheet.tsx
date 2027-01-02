import { Dialog } from "radix-ui";
import { useEffect, useRef } from "react";
import { useSay } from "~/store/store";
import { IconButton } from "./button";
import { Icon } from "./icon";

type SheetProps = {
	title: string;
	text?: string;
	onClose: () => void;
	children?: React.ReactNode;
};

const smallScreen =
	"(width < 64rem) and (prefers-reduced-motion: no-preference)";
let openSheets = 0;

function moveScreenBack() {
	const screen = document.querySelector<HTMLElement>("#screen");
	if (!screen) return;
	openSheets++;
	if (openSheets === 1 && matchMedia(smallScreen).matches) {
		const below = screen.offsetHeight - scrollY - innerHeight;
		screen.style.setProperty("--below", `${below}px`);
		screen.style.setProperty("--above", `${scrollY}px`);
		screen.dataset.behind = "true";
	}
	return () => {
		openSheets--;
		if (openSheets === 0 && screen.dataset.behind) bringScreenBack(screen);
	};
}

async function bringScreenBack(screen: HTMLElement) {
	screen.dataset.behind = "leaving";
	await Promise.allSettled(screen.getAnimations().map((move) => move.finished));
	if (screen.dataset.behind !== "leaving") return;
	delete screen.dataset.behind;
	screen.style.removeProperty("--below");
}

function keepToastUsable(event: Event) {
	const target = event.target as Element;
	if (target.closest("[data-sonner-toaster]")) event.preventDefault();
}

export function Sheet({ title, text, onClose, children }: SheetProps) {
	const box = useRef<HTMLDivElement>(null);
	const say = useSay();

	useEffect(moveScreenBack, []);

	useEffect(() => {
		const screen = window.visualViewport;
		if (!screen) return;

		function clearKeyboard() {
			if (!screen || screen.scale > 1) return;
			const hidden = innerHeight - screen.height - screen.offsetTop;
			box.current?.style.setProperty("--keyboard", `${Math.max(0, hidden)}px`);
			if (hidden > 0 && box.current?.contains(document.activeElement)) {
				document.activeElement?.scrollIntoView({ block: "nearest" });
			}
		}
		screen.addEventListener("resize", clearKeyboard);
		return () => screen.removeEventListener("resize", clearKeyboard);
	}, []);

	return (
		<Dialog.Root open onOpenChange={onClose}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-30 bg-[rgb(20_8_12/0.5)] transition-opacity duration-200 starting:opacity-0" />
				<Dialog.Content
					ref={box}
					aria-describedby={text ? undefined : ""}
					onOpenAutoFocus={(event) => {
						const first =
							box.current?.querySelector<HTMLElement>("[data-focus]");
						if (!first) return;
						event.preventDefault();
						first.focus();
					}}
					onInteractOutside={keepToastUsable}
					onKeyDown={(event) => event.stopPropagation()}
					className="sheet"
				>
					<div className="flex flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:p-6">
						<div className="flex items-start gap-4">
							<div className="grow pt-2">
								<Dialog.Title className="text-lg">{title}</Dialog.Title>
								{text && (
									<Dialog.Description className="mt-2 text-muted text-sm">
										{text}
									</Dialog.Description>
								)}
							</div>
							<Dialog.Close asChild>
								<IconButton label={say("Close")} className="-mt-1 -me-2">
									<Icon name="close" />
								</IconButton>
							</Dialog.Close>
						</div>
						{children}
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
