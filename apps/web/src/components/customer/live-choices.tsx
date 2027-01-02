import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DateRangeSheet } from "~/components/common/date-range";
import { GoogleButton } from "~/components/common/google-button";
import { Button, Spinner } from "~/components/ui/button";
import { Chips } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { PriceLine } from "~/components/ui/rolling-price";
import { problemOf, send, useProfile } from "~/hooks/use-customer";
import { useEventDate } from "~/hooks/use-event-date";
import type { Listing } from "~/lib/catalog";
import { itemAvailability } from "~/store/availability-query";
import { addDays, rangeText } from "~/store/dates";
import type { Availability } from "~/store/rules";
import { useSay } from "~/store/store";
import { Reconnecting, StockText } from "./pieces-left";

export function LiveChoices({ listing }: { listing: Listing }) {
	const say = useSay();
	const { date: asked, days, size: askedSize, choose } = useEventDate();
	const [open, setOpen] = useState(false);
	const { id, sizes, price } = listing;
	const { data, isError, isPaused, isPending } = useQuery(
		itemAvailability(id, asked, days),
	);
	const date = data === null ? "" : asked;
	const size = sizes.length === 1 ? sizes[0] : askedSize;
	const hasSize = sizes.length === 0 || sizes.includes(size);
	const stockOf = (name: string) =>
		data?.[0]?.sizes.find((item) => item.size === name)?.left;

	function stock(): Availability {
		if (!date) return { kind: "pickDate" };
		if (!hasSize) return { kind: "pickSize" };
		const left = stockOf(sizes.length === 0 ? "" : size) ?? 0;
		if (left === 0) return { kind: "out" };
		return { kind: "left", left, size, fast: false };
	}

	return (
		<div className="flex flex-col gap-2">
			{sizes.length > 1 && (
				<div className="pb-2">
					<Chips
						label={say("Size")}
						single
						options={sizes.map((name) => ({
							value: name,
							text: say(name),
							out: stockOf(name) === 0,
						}))}
						chosen={hasSize ? [size] : []}
						onChange={([chosen = ""]) => choose({ size: chosen })}
					/>
				</div>
			)}
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<span>{say("Dates")}</span>
				<Button onClick={() => setOpen(true)}>
					<Icon name="cal" />
					{date ? rangeText(date, days, say) : say("Choose")}
				</Button>
			</div>
			<PriceLine
				amount={price * days}
				text={say(
					days === 1
						? "Total {price} for 1 day"
						: "Total {price} for {days} days",
					{ days },
				)}
			/>
			<div role="status" className="min-h-7 text-sm">
				{date && (isError || isPaused) ? (
					<Reconnecting />
				) : date && isPending ? (
					<Spinner />
				) : (
					<StockText stock={stock()} from={date} days={days} />
				)}
			</div>
			{date &&
				hasSize &&
				!isPending &&
				stockOf(sizes.length === 0 ? "" : size) === 0 && (
					<NotifyMe listingId={id} size={size} date={date} days={days} />
				)}
			{open && (
				<DateRangeSheet
					from={date}
					to={date && addDays(date, days - 1)}
					canPickTaken
					isTaken={() => false}
					onSave={(from, count) => {
						choose({ date: from, days: count });
						setOpen(false);
					}}
					onClose={() => setOpen(false)}
				/>
			)}
		</div>
	);
}

type NotifyMeProps = {
	listingId: number;
	size: string;
	date: string;
	days: number;
};

function NotifyMe({ listingId, size, date, days }: NotifyMeProps) {
	const say = useSay();
	const { me } = useProfile();
	const [note, setNote] = useState("");
	if (me === undefined) return null;
	if (me === null) {
		return (
			<div className="flex flex-col items-start gap-2">
				<p className="text-sm">
					{say("Sign in to get an alert when it is free.")}
				</p>
				<GoogleButton />
			</div>
		);
	}
	return (
		<div className="flex flex-col items-start gap-2">
			<Button
				onClick={async () => {
					const response = await send("alerts", "POST", {
						listingId,
						date,
						days,
						...(size && { size }),
					});
					setNote(
						response.ok
							? say("We will tell you if it becomes free.")
							: say(await problemOf(response)),
					);
				}}
			>
				<Icon name="bell" />
				{say("Notify me")}
			</Button>
			<p role="status" className="min-h-5 text-sm">
				{note}
			</p>
		</div>
	);
}
