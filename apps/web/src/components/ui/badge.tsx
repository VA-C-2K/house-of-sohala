import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
	"inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-sm",
	{
		variants: {
			variant: {
				good: "bg-good text-good-text",
				warn: "bg-warn text-warn-text",
				bad: "bg-bad text-bad-text",
				new: "bg-selected font-bold",
				plain: "bg-soft",
			},
		},
		defaultVariants: { variant: "plain" },
	},
);

export type Tone = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

const statusTones: Record<string, Tone> = {
	New: "new",
	Waiting: "warn",
	Declined: "bad",
	Accepted: "good",
	Booked: "good",
	Confirmed: "good",
	"Date change requested": "warn",
	"Cancellation under review": "warn",
	Cancelled: "bad",
};

export function toneFor(status: string) {
	return statusTones[status] ?? "plain";
}

type BadgeProps = { variant?: Tone; children: React.ReactNode };

export function Badge({ variant, children }: BadgeProps) {
	return <span className={badgeVariants({ variant })}>{children}</span>;
}
