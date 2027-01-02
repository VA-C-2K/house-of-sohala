import type { Team } from "@sohala/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { RoleGate } from "~/components/common/role-gate";
import { LeadRow } from "~/components/lender/lead-row";
import { useLeadSheet } from "~/components/lender/lead-sheet";
import { ActionStatus } from "~/components/ui/action-status";
import { Calendar } from "~/components/ui/calendar";
import { Switch } from "~/components/ui/switch";
import { useAccess } from "~/hooks/use-access";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { setRegisterMonth } from "~/lib/register-month";
import { accountQuery } from "~/store/account-query";
import { addDays, dateOf, longDate } from "~/store/dates";
import { isRecorded, jobsOn, jobText, movesOn } from "~/store/register";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Lead } from "~/store/types";
import type { Route } from "./+types/calendar";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Calendar");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Register lang={loaderData.lang} />
		</RoleGate>
	);
}

type Card = { lead: Lead; when?: string };
type Group = { title: string; cards: Card[] };

function jobGroups(leads: Lead[], teams: Team[], day: string): Group[] {
	const cards = jobsOn(leads, day).map(({ lead, job }) => ({
		lead,
		when: jobText(job, teams),
		start: job.start,
	}));
	return [
		{
			title: "Morning",
			cards: cards.filter(({ start }) => start < "15:00"),
		},
		{ title: "Evening", cards: cards.filter(({ start }) => start >= "15:00") },
	];
}

function itemGroups(leads: Lead[], day: string, today: string): Group[] {
	const moves = leads
		.filter(isRecorded)
		.map((lead) => ({ lead, ...movesOn(lead, day, today) }));
	return [
		{ title: "Going out", cards: moves.filter(({ goesOut }) => goesOut) },
		{ title: "Coming back", cards: moves.filter(({ comesBack }) => comesBack) },
		{ title: "Still out", cards: moves.filter(({ isOut }) => isOut) },
	];
}

function Register({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const act = useAction();
	const today = dateOf(state.now);
	const client = useQueryClient();
	const [params] = useSearchParams();
	const [day, setDay] = useState(params.get("day") ?? today);
	const loadMonth = useCallback(
		(month: string) => {
			setRegisterMonth(month);
			if (
				`${month}-31` > addDays(today, 89) ||
				`${month}-01` < addDays(today, -90)
			) {
				client.invalidateQueries(accountQuery);
			}
		},
		[client, today],
	);
	const { open, sheet } = useLeadSheet();
	const { isReadOnly } = useAccess();
	const { lender } = state;
	if (!lender?.shop) {
		return <Navigate to={localePath(lang, "/lender")} replace />;
	}
	const { leads, shop } = lender;
	const service = isService(shop.category);
	const groupsOn = (date: string) =>
		service
			? jobGroups(leads, shop.teams, date)
			: itemGroups(leads, date, today);
	const countOn = (date: string) => {
		const cards = groupsOn(date).flatMap((group) => group.cards);
		return service
			? cards.length
			: new Set(cards.map(({ lead }) => lead.ref)).size;
	};
	const groups = groupsOn(day).filter(({ cards }) => cards.length > 0);
	const isClosed = shop.closedDays.includes(day);

	return (
		<div className="grid grid-cols-1 items-start gap-6 px-4 py-4 lg:grid-cols-2 lg:px-6">
			<h1 className="sr-only">{say("Calendar")}</h1>
			<Calendar
				say={say}
				now={state.now}
				selected={day}
				startAt={day}
				showPast
				canPickTaken
				isTaken={(date) => shop.closedDays.includes(date)}
				countFor={countOn}
				onSelect={setDay}
				onMonth={loadMonth}
			/>
			<section>
				<h2 className="text-lg">{longDate(day, say)}</h2>
				{service && day >= today && (
					<Switch
						label={say("Open for customers")}
						on={!isClosed}
						disabled={isReadOnly}
						className="my-2 w-full justify-between"
						onChange={(isOpen) => {
							act.run(
								{ type: "closeDay", date: day, closed: !isOpen },
								{
									note: say(isOpen ? "The day is open" : "The day is closed"),
								},
							);
						}}
					>
						{say(isClosed ? "Closed for customers" : "Open for customers")}
					</Switch>
				)}
				{service && (
					<ActionStatus error={act.error} note={act.note} status={act.status} />
				)}
				{groups.length === 0 && (
					<p className="py-4 text-muted">{say("No bookings on this day.")}</p>
				)}
				{groups.map(({ title, cards }) => (
					<div key={title} className="mt-4">
						<h3 className="font-bold text-sm">{say(title)}</h3>
						<ul>
							{cards.map(({ lead, when }) => (
								<li
									key={`${lead.ref}-${when}`}
									className="border-line border-b"
								>
									<LeadRow
										lead={lead}
										when={when}
										onOpen={() => open(lead.ref)}
									/>
								</li>
							))}
						</ul>
					</div>
				))}
			</section>
			{sheet}
		</div>
	);
}
