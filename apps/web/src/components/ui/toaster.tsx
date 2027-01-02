import { Toaster as Sonner } from "sonner";
import { useStore } from "~/store/store";

const offset = { bottom: "var(--toast-bottom)", left: 16, right: 16 };

export function Toaster() {
	const { say } = useStore();
	return (
		<Sonner
			position="bottom-right"
			visibleToasts={1}
			duration={5000}
			offset={offset}
			mobileOffset={offset}
			containerAriaLabel={say("Messages")}
			className="pointer-events-auto [--toast-bottom:11rem] lg:[--toast-bottom:7rem]"
			toastOptions={{
				unstyled: true,
				classNames: {
					toast:
						"flex min-h-14 w-full items-center gap-4 rounded-xl bg-menu py-1 pe-1 ps-4 text-sm text-text shadow-soft ring-1 ring-line lg:w-96",
					content: "grow",
					title: "font-bold",
					actionButton:
						"press min-h-12 shrink-0 cursor-pointer rounded-xl px-4 font-bold",
				},
			}}
		/>
	);
}
