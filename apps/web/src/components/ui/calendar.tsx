import { useEffect, useState } from "react";
import { tick } from "~/lib/haptic";
import { addDays, dateOf, longDate, monthTitle, type Say } from "~/store/dates";
import { IconButton } from "./button";
import { Icon } from "./icon";

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type CalendarProps = {
	say: Say;
	now: number;
	selected?: string;
	selectedTo?: string;
	startAt?: string;
	isTaken: (date: string) => boolean;
	canPickTaken?: boolean;
	countFor?: (date: string) => number;
	showPast?: boolean;
	onSelect: (date: string) => void;
	onMonth?: (month: string) => void;
};

export function Calendar({
	say,
	now,
	selected,
	selectedTo,
	startAt,
	isTaken,
	canPickTaken,
	countFor,
	showPast,
	onSelect,
	onMonth,
}: CalendarProps) {
	const today = dateOf(now);
	const [month, setMonth] = useState((startAt || today).slice(0, 7));
	useEffect(() => onMonth?.(month), [month, onMonth]);
	const first = `${month}-01`;
	const offset = new Date(`${first}T00:00:00Z`).getUTCDay();
	const nextMonth = addDays(first, 32).slice(0, 7);
	const days: string[] = [];
	for (let day = first; day.startsWith(month); day = addDays(day, 1)) {
		days.push(day);
	}

	return (
		<div>
			<div className="flex items-center justify-between">
				<IconButton
					label={say("Earlier month")}
					disabled={!showPast && month <= today.slice(0, 7)}
					onClick={() => setMonth(addDays(first, -1).slice(0, 7))}
				>
					<Icon name="back" />
				</IconButton>
				<b aria-live="polite">{monthTitle(month, say)}</b>
				<IconButton
					label={say("Later month")}
					onClick={() => setMonth(nextMonth)}
				>
					<Icon name="next" />
				</IconButton>
			</div>
			<div className="-mx-2 grid grid-cols-7 text-center text-sm sm:mx-0">
				{weekDays.map((name) => (
					<span key={name} className="py-2 text-muted">
						{say(name)}
					</span>
				))}
				{days.map((day, index) => {
					const taken = isTaken(day);
					const count = countFor?.(day) ?? 0;
					const last = selectedTo || selected;
					const chosen = !!selected && !!last && day >= selected && day <= last;
					const corners = `${day === selected ? "rounded-s-lg" : ""} ${day === last ? "rounded-e-lg" : ""}`;
					return (
						<button
							key={day}
							type="button"
							style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
							disabled={(!showPast && day < today) || (taken && !canPickTaken)}
							aria-current={day === today ? "date" : undefined}
							aria-pressed={chosen}
							aria-label={`${longDate(day, say)}${taken ? `, ${say("not available")}` : ""}${count > 0 ? `, ${say("{count} bookings", { count })}` : ""}`}
							onClick={() => {
								tick();
								onSelect(day);
							}}
							className={`press grid min-h-12 cursor-pointer place-items-center content-center leading-tight disabled:cursor-default disabled:text-muted disabled:opacity-60 aria-[current=date]:font-bold aria-[current=date]:ring-1 aria-[current=date]:ring-text aria-pressed:bg-button aria-pressed:text-on-brand ${chosen ? corners : "rounded-lg"} ${taken ? "line-through" : ""}`}
						>
							{Number(day.slice(8))}
							{countFor && (
								<span
									className={`min-w-5 rounded-full px-1 text-sm ${count > 0 ? "bg-selected text-text" : "invisible"}`}
								>
									{count}
								</span>
							)}
						</button>
					);
				})}
			</div>
		</div>
	);
}
