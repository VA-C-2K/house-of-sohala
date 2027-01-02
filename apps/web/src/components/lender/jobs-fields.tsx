import type { Job } from "@sohala/shared";
import { useState } from "react";
import { DateRangeSheet } from "~/components/common/date-range";
import { Actions, Button, IconButton } from "~/components/ui/button";
import { Chips, TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { longDate } from "~/store/dates";
import {
	firstTeamId,
	isRecorded,
	jobIsReady,
	timesClash,
} from "~/store/register";
import { useStore } from "~/store/store";

const usualTimes = {
	Morning: { start: "07:00", end: "12:00" },
	Evening: { start: "17:00", end: "22:00" },
};

export function newJob(date = "", teamId = 1, start = ""): Job {
	return { date, start, end: "", place: "", teamId };
}

type JobsFieldsProps = {
	jobs: Job[];
	bookingRef?: string;
	onChange: (jobs: Job[]) => void;
};

export function JobsFields({ jobs, bookingRef, onChange }: JobsFieldsProps) {
	const { state, say } = useStore();
	const [choosing, setChoosing] = useState<number | null>(null);
	const { leads = [], shop } = state.lender ?? {};
	const teams = shop?.teams.filter(({ active }) => active) ?? [];
	const otherJobs = leads
		.filter((lead) => lead.ref !== bookingRef && isRecorded(lead))
		.flatMap((lead) => lead.jobs);
	const change = (index: number, part: Partial<Job>) =>
		onChange(
			jobs.map((job, place) => (place === index ? { ...job, ...part } : job)),
		);

	return (
		<div className="flex flex-col gap-6">
			{[...jobs.entries()].map(([index, job]) => {
				const others = [...otherJobs, ...jobs.filter((item) => item !== job)];
				const hasClash = others.some((other) => timesClash(job, other));
				return (
					<fieldset
						key={index}
						className="flex min-w-0 flex-col gap-4 rounded-xl p-4 ring-1 ring-line"
					>
						<legend className="sr-only">
							{say("Job {number}", { number: index + 1 })}
						</legend>
						<div className="flex items-center justify-between gap-2">
							<Button onClick={() => setChoosing(index)}>
								<Icon name="cal" />
								{job.date ? longDate(job.date, say) : say("Choose a date")}
							</Button>
							{jobs.length > 1 && (
								<IconButton
									label={say("Remove job {number}", { number: index + 1 })}
									onClick={() => onChange(jobs.filter((item) => item !== job))}
								>
									<Icon name="trash" />
								</IconButton>
							)}
						</div>
						<Chips
							label={say("Time")}
							single
							options={Object.keys(usualTimes).map((name) => ({
								value: name,
								text: say(name),
							}))}
							chosen={Object.entries(usualTimes)
								.filter(
									([, time]) =>
										time.start === job.start && time.end === job.end,
								)
								.map(([name]) => name)}
							onChange={([name]) =>
								change(index, usualTimes[name as keyof typeof usualTimes])
							}
						/>
						<div className="grid grid-cols-2 gap-2">
							<TextField
								label={say("Start")}
								type="time"
								value={job.start}
								onChange={(start) => change(index, { start })}
							/>
							<TextField
								label={say("End")}
								type="time"
								value={job.end}
								onChange={(end) => change(index, { end })}
							/>
						</div>
						<TextField
							label={say("Place")}
							value={job.place}
							onChange={(place) => change(index, { place })}
						/>
						{teams.length > 1 && (
							<Chips
								label={say("Team")}
								single
								options={teams.map(({ id, name }) => ({
									value: String(id),
									text: name,
								}))}
								chosen={[String(job.teamId)]}
								onChange={([team]) => change(index, { teamId: Number(team) })}
							/>
						)}
						{job.date && !jobIsReady(job) && (
							<p role="status" className="text-bad-text text-sm">
								{say("Add both the start and the end time.")}
							</p>
						)}
						{hasClash && (
							<p
								role="status"
								className="flex items-center gap-2 rounded-xl bg-warn p-4 text-sm text-warn-text"
							>
								<Icon name="alert" />
								{say(
									"This team has another job at this time. You can still save.",
								)}
							</p>
						)}
					</fieldset>
				);
			})}
			<Actions>
				<Button
					onClick={() =>
						onChange([...jobs, newJob("", firstTeamId(shop?.teams))])
					}
				>
					<Icon name="plus" />
					{say("Add another job")}
				</Button>
			</Actions>
			{choosing !== null && (
				<DateRangeSheet
					title={say("Date of this job")}
					from={jobs[choosing].date}
					oneDay
					showPast
					isTaken={() => false}
					onSave={(date) => {
						change(choosing, { date });
						setChoosing(null);
					}}
					onClose={() => setChoosing(null)}
				/>
			)}
		</div>
	);
}
