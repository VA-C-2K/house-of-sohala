import { Popover as Primitive } from "radix-ui";

export const PopoverClose = Primitive.Close;

type PopoverProps = {
	title: string;
	trigger: React.ReactNode;
	align: "start" | "end";
	children: React.ReactNode;
};

export function Popover({ title, trigger, align, children }: PopoverProps) {
	return (
		<Primitive.Root>
			<Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
			<Primitive.Portal>
				<Primitive.Content
					aria-label={title}
					align={align}
					sideOffset={8}
					collisionPadding={16}
					className="z-20 max-h-(--radix-popover-content-available-height) w-[min(22rem,calc(100vw-2rem))] origin-(--radix-popover-content-transform-origin) overflow-y-auto rounded-2xl bg-menu p-2 text-text shadow-soft ring-1 ring-line transition-all duration-200 ease-out starting:scale-90 starting:opacity-0"
				>
					<h2 className="px-4 py-2 text-lg">{title}</h2>
					{children}
				</Primitive.Content>
			</Primitive.Portal>
		</Primitive.Root>
	);
}
