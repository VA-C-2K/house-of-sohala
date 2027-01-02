import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DateRangeSheet } from "~/components/common/date-range";
import { Badge } from "~/components/ui/badge";
import { Button, Spinner } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { useEventDate } from "~/hooks/use-event-date";
import { artistAvailability } from "~/store/availability-query";
import { hourText, shortDate } from "~/store/dates";
import { useSay } from "~/store/store";
import { Reconnecting } from "./pieces-left";

export function ArtistTime({ lenderId }: { lenderId: number }) {
	const say = useSay();
	const { date: asked, time, choose } = useEventDate();
	const [open, setOpen] = useState(false);
	const { data, isError, isPaused, isPending } = useQuery(
		artistAvailability(lenderId, asked, time),
	);
	const date = data === null ? "" : asked;
	const isChosen = !!date && !!time;

	return (
		<div className="flex flex-col gap-2">
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<span>{say("Date and time")}</span>
				<Button onClick={() => setOpen(true)}>
					<Icon name="cal" />
					{date ? shortDate(date, say) : say("Choose")}
					{date && time && `, ${hourText(time)}`}
				</Button>
			</div>
			<div role="status" className="min-h-7 text-sm">
				{!isChosen ? (
					say("Choose your date and time to see if this artist is free.")
				) : isError || isPaused ? (
					<Reconnecting />
				) : isPending ? (
					<Spinner />
				) : data?.busy ? (
					<Badge variant="bad">{say("Busy at this time")}</Badge>
				) : (
					<Badge variant="good">{say("Free at this time")}</Badge>
				)}
			</div>
			{open && (
				<DateRangeSheet
					from={date}
					at={time}
					oneDay
					withTime
					canPickTaken
					isTaken={() => false}
					onSave={(day, _, at) => {
						choose({ date: day, time: at });
						setOpen(false);
					}}
					onClose={() => setOpen(false)}
				/>
			)}
		</div>
	);
}
