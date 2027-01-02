import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Choice } from "~/components/ui/choice";
import { addDays, dateOf, shortDate } from "~/store/dates";
import { useStore } from "~/store/store";
import type { Counted, Measure } from "~/store/types";

const ranges = ["7", "30"] as const;

function sum(values: number[]) {
	return values.reduce((total, value) => total + value, 0);
}

type NumberChartsProps = {
	measures: Measure[];
	children?: React.ReactNode;
};

export function NumberCharts({ measures, children }: NumberChartsProps) {
	const { state, say } = useStore();
	const [range, setRange] = useState<(typeof ranges)[number]>("7");
	const [chosen, setChosen] = useState(measures[0].name);
	const [asTable, setAsTable] = useState(false);
	const [active, setActive] = useState<number | null>(null);
	const count = Number(range);
	const measure = measures.find(({ name }) => name === chosen) ?? measures[0];
	const values = measure.values.slice(-count);
	const highest = Math.max(...values, 1);
	const step = highest > 40 ? 10 : highest > 10 ? 5 : 1;
	const middle = Math.ceil(highest / 2 / step) * step;
	const top = middle * 2;
	const today = dateOf(state.now);
	const days = values.map((value, index) => ({
		value,
		date: addDays(today, index - count + 1),
	}));
	const shown = active === null ? days.length - 1 : active;

	return (
		<div className="flex flex-col gap-2">
			<div className="self-start">
				<Choice
					label={say("Period")}
					options={ranges}
					names={{ 7: say("7 days"), 30: say("30 days") }}
					value={range}
					onChange={(value) => {
						setRange(value);
						setActive(null);
					}}
				/>
			</div>
			<div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
				{measures.map((item) => {
					const recent = item.values.slice(-count);
					const total = item.latest ? recent.at(-1) : sum(recent);
					const before = item.latest
						? (item.values.at(-count - 1) ?? item.values[0])
						: sum(item.values.slice(-count * 2, -count));
					const more = (total ?? 0) - before;
					return (
						<button
							key={item.name}
							type="button"
							aria-pressed={item === measure}
							onClick={() => setChosen(item.name)}
							className="press flex cursor-pointer flex-col items-start rounded-xl p-4 text-start text-sm ring-1 ring-line aria-pressed:bg-soft aria-pressed:ring-text"
						>
							<span className="text-muted">{say(item.name)}</span>
							<b className="text-xl">{total?.toLocaleString("en-IN")}</b>
							{range === "7" && (
								<span className="text-muted">
									{more === 0
										? say("Same as last week")
										: say(
												more > 0
													? "{count} more than last week"
													: "{count} fewer than last week",
												{ count: Math.abs(more) },
											)}
								</span>
							)}
						</button>
					);
				})}
				{children}
			</div>
			<div className="rounded-xl p-4 ring-1 ring-line">
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
					<div>
						<h3 className="font-bold text-sm">{say(measure.title)}</h3>
						<p className="text-muted text-sm">
							{shortDate(days[shown].date, say)}: {days[shown].value}
						</p>
					</div>
					<Button onClick={() => setAsTable(!asTable)}>
						{say(asTable ? "Show chart" : "Show table")}
					</Button>
				</div>
				{asTable ? (
					<table className="mt-4 w-full text-sm">
						<tbody>
							{days.map(({ date, value }) => (
								<tr key={date} className="border-line border-b">
									<th scope="row" className="py-2 text-start font-normal">
										{shortDate(date, say)}
									</th>
									<td className="py-2 text-end tabular-nums">{value}</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
						<div
							aria-hidden="true"
							className="-my-2 flex flex-col justify-between text-end text-muted text-sm leading-4"
						>
							<span>{top}</span>
							<span>{middle}</span>
							<span>0</span>
						</div>
						<div className="relative flex h-36 items-end border-line border-t border-b">
							<span className="absolute inset-x-0 top-1/2 border-line border-t" />
							{days.map(({ date, value }, index) => (
								<button
									key={date}
									type="button"
									aria-label={`${shortDate(date, say)}: ${value}`}
									onPointerEnter={() => setActive(index)}
									onFocus={() => setActive(index)}
									onClick={() => setActive(index)}
									className="relative flex h-full min-w-0 grow basis-0 cursor-pointer flex-col justify-end px-px"
								>
									<span
										style={{ height: `${(value / top) * 100}%` }}
										className={`mx-auto w-full max-w-6 rounded-t-sm bg-bar ${index === shown ? "" : "opacity-60"}`}
									/>
								</button>
							))}
						</div>
						{range === "7" && (
							<div
								aria-hidden="true"
								className="col-start-2 flex pt-2 text-center text-muted text-sm"
							>
								{days.map(({ date }) => (
									<span
										key={date}
										className="min-w-0 grow basis-0 overflow-hidden"
									>
										{date === today
											? say("Today")
											: shortDate(date, say).split(" ")[0]}
									</span>
								))}
							</div>
						)}
					</div>
				)}
			</div>
		</div>
	);
}

type BarListProps = {
	title: string;
	text?: string;
	rows: Counted[];
};

export function BarList({ title, text, rows }: BarListProps) {
	const { say } = useStore();
	const top = Math.max(...rows.map(({ count }) => count), 1);
	return (
		<div className="rounded-xl p-4 text-sm ring-1 ring-line">
			<h3 className="font-bold">{say(title)}</h3>
			{text && <p className="text-muted">{text}</p>}
			<ul className="mt-2 flex flex-col gap-2">
				{rows.map(({ name, count }) => (
					<li
						key={name}
						className="grid grid-cols-[8rem_1fr_auto] items-center gap-2"
					>
						<span>{say(name)}</span>
						<span
							style={{ width: `${(count / top) * 100}%` }}
							className="h-3 rounded-e-sm bg-bar"
						/>
						<b className="tabular-nums">{count}</b>
					</li>
				))}
			</ul>
		</div>
	);
}
