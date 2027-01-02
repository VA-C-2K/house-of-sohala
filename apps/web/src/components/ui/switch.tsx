import { Switch as Primitive } from "radix-ui";
import { tick } from "~/lib/haptic";
import { cn } from "~/lib/utils";

type SwitchProps = {
	label: string;
	on: boolean;
	children: React.ReactNode;
	disabled?: boolean;
	className?: string;
	onChange: (on: boolean) => void;
};

export function Switch({
	label,
	on,
	children,
	disabled,
	className,
	onChange,
}: SwitchProps) {
	return (
		<Primitive.Root
			aria-label={label}
			checked={on}
			disabled={disabled}
			onCheckedChange={(next) => {
				tick();
				onChange(next);
			}}
			className={cn(
				"press group flex min-h-12 cursor-pointer items-center gap-2 text-start disabled:cursor-default disabled:opacity-50",
				className,
			)}
		>
			{children}
			<span className="h-7 w-12 shrink-0 rounded-full bg-edge p-1 transition-colors group-data-[state=checked]:bg-good-text">
				<Primitive.Thumb className="block size-5 origin-left rounded-full bg-page transition-transform duration-200 ease-(--ease-spring) group-active:scale-x-125 group-disabled:scale-x-100 data-[state=checked]:origin-right data-[state=checked]:translate-x-5 rtl:origin-right rtl:data-[state=checked]:origin-left rtl:data-[state=checked]:-translate-x-5" />
			</span>
		</Primitive.Root>
	);
}
