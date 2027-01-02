import { cva, type VariantProps } from "class-variance-authority";
import { Check, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { tick } from "~/lib/haptic";
import { cn } from "~/lib/utils";

export const buttonVariants = cva(
	"press relative inline-flex min-h-12 max-w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 font-bold text-sm disabled:cursor-default disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress",
	{
		variants: {
			variant: {
				main: "bg-button text-on-brand",
				plain: "bg-surface ring-1 ring-line",
			},
		},
		defaultVariants: { variant: "plain" },
	},
);

const tickTime = 900;
const holdTime = 1000;

export type Status = "saving" | "saved" | undefined;

type ButtonProps = React.ComponentProps<"button"> &
	VariantProps<typeof buttonVariants> & {
		pending?: boolean;
		hold?: boolean;
		status?: Status;
		busyText?: string;
		doneText?: string;
	};

export function Button({
	variant,
	pending,
	hold,
	status,
	busyText,
	doneText,
	onClick,
	className,
	children,
	...props
}: ButtonProps) {
	const [stage, setStage] = useState<"ready" | "waiting" | "done">("ready");
	const shown: Status =
		status ??
		(pending || stage === "waiting"
			? "saving"
			: stage === "done"
				? "saved"
				: undefined);
	const busy = shown === "saving" || stage !== "ready";
	const hasText = !!busyText && !!doneText;
	const isShown = useRef(true);
	const [isHeld, setIsHeld] = useState(false);
	const holding = useRef(0);

	useEffect(() => {
		isShown.current = true;
		return () => {
			isShown.current = false;
			clearTimeout(holding.current);
		};
	}, []);

	async function press(event: React.MouseEvent<HTMLButtonElement>) {
		if (busy) return event.preventDefault();
		const result: unknown = onClick?.(event);
		if (!(result instanceof Promise)) return;
		setStage("waiting");
		try {
			const afterTick: unknown = await result;
			if (typeof afterTick !== "function" && afterTick !== true) return;
			setStage("done");
			await new Promise((resolve) => setTimeout(resolve, tickTime));
			if (isShown.current && typeof afterTick === "function") afterTick();
		} finally {
			setStage("ready");
		}
	}

	function startHold(event: React.PointerEvent<HTMLButtonElement>) {
		if (busy || event.button !== 0) return;
		setIsHeld(true);
		holding.current = window.setTimeout(() => {
			setIsHeld(false);
			tick();
			press(event);
		}, holdTime);
	}

	function stopHold() {
		setIsHeld(false);
		clearTimeout(holding.current);
	}

	const holdProps = hold && {
		"data-held": isHeld || undefined,
		onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
			if (event.detail === 0) press(event);
		},
		onPointerDown: startHold,
		onPointerUp: stopHold,
		onPointerLeave: stopHold,
		onPointerCancel: stopHold,
		onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
	};

	return (
		<button
			type="button"
			{...props}
			aria-busy={busy || undefined}
			onClick={press}
			{...holdProps}
			className={cn(
				buttonVariants({ variant }),
				!hasText && "to-circle",
				hold && "hold-fill",
				className,
			)}
		>
			{hasText ? (
				<span className="grid place-items-center">
					<span
						aria-hidden={!!shown}
						className={cn(
							"col-start-1 row-start-1 inline-flex items-center gap-2 transition-[opacity,scale] duration-150",
							shown && "scale-90 opacity-0",
						)}
					>
						{children}
					</span>
					<span
						aria-hidden={!shown}
						className={cn(
							"col-start-1 row-start-1 inline-flex items-center gap-2 transition-[opacity,scale] duration-150",
							!shown && "scale-90 opacity-0",
						)}
					>
						{shown ? (
							<StatusIcon status={shown} />
						) : (
							<span className="size-5" />
						)}
						{shown === "saved" ? doneText : busyText}
					</span>
				</span>
			) : (
				children
			)}
			{!hasText && shown && (
				<span className="absolute inset-0 grid place-items-center rounded-xl bg-inherit animate-[appear_150ms_200ms_both]">
					<StatusIcon status={shown} />
				</span>
			)}
		</button>
	);
}

export function Spinner() {
	return (
		<LoaderCircle
			aria-hidden
			className="size-5 shrink-0 animate-spin motion-reduce:animate-[spin_3s_linear_infinite]"
		/>
	);
}

export function StatusIcon({ status }: { status: Status }) {
	if (status === "saving") return <Spinner />;
	return (
		<Check
			aria-hidden
			className="size-5 shrink-0 animate-[appear_150ms_both]"
			strokeWidth={2.5}
		/>
	);
}

type IconButtonProps = React.ComponentProps<"button"> & {
	label: string;
	boxed?: boolean;
};

export function IconButton({
	label,
	boxed,
	className,
	...props
}: IconButtonProps) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			{...props}
			className={cn(
				"press grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl disabled:opacity-40",
				boxed && "bg-surface ring-1 ring-line",
				className,
			)}
		/>
	);
}

export function Actions({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex flex-wrap items-center justify-end gap-2">
			{children}
		</div>
	);
}
