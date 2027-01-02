import { maxCustomerDays } from "@sohala/shared";
import { useState } from "react";
import { Actions, Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import { TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { addDays, daysBetween, rangeText } from "~/store/dates";
import { useMaybeStore, useSay } from "~/store/store";

type DateRangeSheetProps = {
	title?: string;
	from?: string;
	to?: string;
	at?: string;
	noLimit?: boolean;
	showPast?: boolean;
	text?: string;
	oneDay?: boolean;
	canPickTaken?: boolean;
	withTime?: boolean;
	isTaken: (day: string, time: string) => boolean;
	onSave: (date: string, days: number, time: string) => void;
	onClose: () => void;
};

export function DateRangeSheet({
	title,
	from,
	to,
	at,
	noLimit,
	showPast,
	text,
	oneDay,
	canPickTaken,
	withTime,
	isTaken,
	onSave,
	onClose,
}: DateRangeSheetProps) {
	const say = useSay();
	const state = useMaybeStore()?.state;
	const date = from ?? state?.date ?? "";
	const end = to ?? (date && addDays(date, (state?.days ?? 1) - 1));
	const [first, setFirst] = useState(date);
	const [last, setLast] = useState(oneDay ? "" : end);
	const [time, setTime] = useState(at ?? state?.time ?? "");
	const days = last ? daysBetween(first, last) + 1 : 1;
	const isBusy = withTime && !canPickTaken && !!first && isTaken(first, time);

	function hasTakenDay(from: string, to: string) {
		for (let day = from; day <= to; day = addDays(day, 1)) {
			if (isTaken(day, time)) return true;
		}
		return false;
	}

	function pick(day: string) {
		const isLast =
			!oneDay &&
			first &&
			!last &&
			day >= first &&
			(noLimit || daysBetween(first, day) < maxCustomerDays) &&
			(canPickTaken || !hasTakenDay(first, day));
		if (isLast) return setLast(day);
		setFirst(day);
		setLast("");
	}

	return (
		<Sheet
			title={title ?? say("When is your event?")}
			text={oneDay ? text : say("Tap the first day, then the last day.")}
			onClose={onClose}
		>
			{!oneDay && text && <p className="text-muted text-sm">{text}</p>}
			<Calendar
				say={say}
				now={state?.now ?? Date.now()}
				selected={first}
				selectedTo={last}
				startAt={first}
				canPickTaken={canPickTaken}
				showPast={showPast}
				isTaken={(day) => isTaken(day, time)}
				onSelect={pick}
			/>
			{withTime && (
				<TextField
					label={say(oneDay ? "Time" : "Time for the artist")}
					type="time"
					value={time}
					onChange={setTime}
				/>
			)}
			<p role="status" className="min-h-6 font-bold text-sm">
				{first && rangeText(first, days, say)}
				{days > 1 && `, ${say("{count} days", { count: days })}`}
				{isBusy && (
					<span className="mt-2 flex items-center gap-2 text-bad-text">
						<Icon name="alert" />
						{say("Busy at this time")}
					</span>
				)}
			</p>
			<Actions>
				<Button
					variant="main"
					disabled={!first || (withTime && (!time || isBusy))}
					onClick={() => onSave(first, days, time)}
				>
					{say("Continue")}
				</Button>
			</Actions>
		</Sheet>
	);
}
