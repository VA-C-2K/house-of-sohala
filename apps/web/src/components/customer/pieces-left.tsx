import { Badge } from "~/components/ui/badge";
import { Spinner } from "~/components/ui/button";
import type { Listing } from "~/lib/catalog";
import { clock, shortDate } from "~/store/dates";
import { type Availability, availabilityOf } from "~/store/rules";
import { useSay, useStore } from "~/store/store";

export function Reconnecting() {
	const say = useSay();
	return (
		<span className="flex items-center gap-2 text-muted text-sm">
			<Spinner />
			{say("Reconnecting")}
		</span>
	);
}

export function PiecesLeft({ listing }: { listing: Listing }) {
	const { state } = useStore();
	if (state.offline) return <Reconnecting />;
	return (
		<StockText
			stock={availabilityOf(state, listing)}
			from={state.date}
			days={state.days}
		/>
	);
}

type StockTextProps = { stock: Availability; from: string; days: number };

export function StockText({ stock, from, days }: StockTextProps) {
	const say = useSay();

	if (stock.kind === "pickDate") {
		return say("Choose your date to see what is left.");
	}
	if (stock.kind === "pickSize") {
		return say("Choose a size to see what is left.");
	}
	if (stock.kind === "unsure") {
		return say("No piece is held until the shop confirms your size.");
	}
	if (stock.kind === "out") {
		return <Badge variant="bad">{say("Not available for this date")}</Badge>;
	}
	if (stock.kind === "held") {
		return (
			<Badge variant="good">
				{stock.until
					? say("On hold for you until {time}", {
							time: clock(stock.until, say),
						})
					: say("Kept for you")}
			</Badge>
		);
	}

	const { left, size, fast } = stock;
	const count = left === 1 ? "Only 1 left" : "{left} left";
	const date = shortDate(from, say);
	return (
		<span className="flex flex-wrap items-center gap-x-2 gap-y-1">
			<Badge variant={fast ? "warn" : "good"}>
				<b>{say(fast ? `${count}, going fast` : count, { left })}</b>
			</Badge>
			<span className="text-muted">
				{[
					size && say("Size {size}", { size }),
					days > 1 ? say("{days} days from {date}", { days, date }) : date,
				]
					.filter(Boolean)
					.join(", ")}
			</span>
		</span>
	);
}
