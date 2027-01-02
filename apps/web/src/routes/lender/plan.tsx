import { basicLimits, freePeriod } from "@sohala/shared";
import { useState } from "react";
import { Navigate } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { RoleGate } from "~/components/common/role-gate";
import { ChangePlan } from "~/components/lender/change-plan";
import { MonthResult } from "~/components/lender/month-result";
import { ActionStatus } from "~/components/ui/action-status";
import { Badge } from "~/components/ui/badge";
import { Actions, Button } from "~/components/ui/button";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath, rupees } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { longDate, monthTitle } from "~/store/dates";
import { useStore } from "~/store/store";
import type { Plan } from "~/store/types";
import type { Route } from "./+types/plan";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Plan");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<PlanPage lang={loaderData.lang} />
		</RoleGate>
	);
}

function PlanPage({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const plan = state.lender?.plan;
	if (!plan) {
		return <Navigate to={localePath(lang, "/lender/business")} replace />;
	}
	return (
		<>
			<PageTitle lang={lang} title={say("Plan")} backTo="/lender/business" />
			<div className="grid grid-cols-1 items-start gap-6 px-4 pb-4 lg:grid-cols-2 lg:px-6">
				<Plans plan={plan} />
				<div className="flex flex-col gap-6">
					{plan.bill && <BillCard plan={plan} bill={plan.bill} />}
					<MonthResult />
				</div>
			</div>
		</>
	);
}

const compared = [
	{ name: "Bookings, calendar and money notes", basic: "Yes", full: "Yes" },
	{ name: "Items", basic: "Up to {count}", full: "No limit" },
	{ name: "Shown to customers", basic: "No", full: "Yes" },
	{ name: "Staff logins", basic: "No", full: "Yes" },
	{ name: "Numbers and monthly result", basic: "No", full: "Yes" },
	{ name: "Excel download", basic: "Yes", full: "Yes" },
];

function Plans({ plan }: { plan: Plan }) {
	const { state, say } = useStore();
	const act = useAction();
	const [asking, setAsking] = useState(false);
	const { name, next, month, freeUntil } = plan;
	const other = name === "full" ? "basic" : "full";
	const count = basicLimits.items;
	const heads = [
		{ id: "basic", title: "Basic", price: say("Free") },
		{
			id: "full",
			title: "Full",
			price: say("{price} a month", { price: rupees(month) }),
		},
	];
	const { months, maxMonths, leads, bookings } = freePeriod;

	return (
		<section className="flex flex-col gap-4">
			<table className="w-full table-fixed text-sm">
				<thead>
					<tr className="border-line border-b align-top">
						<td className="w-2/5" />
						{heads.map(({ id, title, price }) => (
							<th
								key={id}
								scope="col"
								className={`p-2 text-start ${id === name ? "rounded-t-xl bg-soft" : ""}`}
							>
								<span className="block text-lg">{say(title)}</span>
								<span className="block font-normal">{price}</span>
								{id === name && (
									<span className="mt-1 block">
										<Badge variant="good">{say("Your plan")}</Badge>
									</span>
								)}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{compared.map((row) => (
						<tr key={row.name} className="border-line border-b">
							<th scope="row" className="py-3 pe-2 text-start font-normal">
								{say(row.name)}
							</th>
							{(["basic", "full"] as const).map((id) => (
								<td key={id} className={`p-2 ${id === name ? "bg-soft" : ""}`}>
									{say(row[id], { count })}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			{name === "full" && !freeUntil && state.lender?.status === "pending" && (
				<p>
					{say("Full is free for {months} months after approval.", { months })}
				</p>
			)}
			{name === "full" && freeUntil && (
				<div>
					<p className="font-bold">
						{say("Free until {date}", { date: longDate(freeUntil, say) })}
					</p>
					<p className="text-muted text-sm">
						{say(
							"It stays free for up to {months} months if the app has not brought you {leads} leads or {bookings} bookings by then.",
							{ months: maxMonths, leads, bookings },
						)}
					</p>
				</div>
			)}
			<p className="text-muted text-sm">
				{say(
					"Each bill is made on the 1st for the month before. A plan change starts on the 1st of the next month.",
				)}
			</p>
			{next && (
				<p role="status" className="rounded-xl bg-warn p-4 text-warn-text">
					{say(
						next.name === "basic"
							? "Basic starts on {date}."
							: "Full starts on {date}.",
						{ date: longDate(next.startsOn, say) },
					)}
				</p>
			)}
			<Actions>
				{next ? (
					<Button
						status={act.status}
						busyText={say("Saving…")}
						doneText={say("Saved")}
						onClick={() => act.run({ type: "changePlan", plan: name })}
					>
						{say(name === "full" ? "Stay on Full" : "Stay on Basic")}
					</Button>
				) : (
					<Button
						variant={other === "full" ? "main" : "plain"}
						onClick={() => setAsking(true)}
					>
						{say(other === "full" ? "Move to Full" : "Move to Basic")}
					</Button>
				)}
			</Actions>
			<ActionStatus error={act.error} />
			{asking && <ChangePlan to={other} onClose={() => setAsking(false)} />}
		</section>
	);
}

type BillCardProps = { plan: Plan; bill: NonNullable<Plan["bill"]> };

function BillCard({ plan, bill }: BillCardProps) {
	const { say } = useStore();
	const states = {
		due: {
			tone: "warn",
			text: say("{count} days left", { count: bill.daysLeft }),
		},
		credit: { tone: "warn", text: say("In credit") },
		hidden: { tone: "bad", text: say("Overdue") },
		paid: { tone: "good", text: say("Paid") },
	} as const;
	const { tone, text } = states[bill.state];
	return (
		<section className="rounded-xl p-4 ring-1 ring-line">
			<div className="flex items-center justify-between">
				<h2 className="font-bold text-sm">
					{say("{month} plan", { month: monthTitle(bill.month, say) })}
				</h2>
				<Badge variant={tone}>{text}</Badge>
			</div>
			<p className="my-2 font-bold text-xl">{rupees(bill.amount)}</p>
			<dl className="facts">
				{bill.state === "paid" ? (
					<>
						<dt>{say("Next bill")}</dt>
						<dd>{longDate(plan.nextBill, say)}</dd>
					</>
				) : (
					<>
						<dt>{say("Due date")}</dt>
						<dd>{longDate(bill.due, say)}</dd>
						<dt>{say("15 days’ credit")}</dt>
						<dd>
							{say("Until {date}", { date: longDate(bill.creditEnds, say) })}
						</dd>
					</>
				)}
			</dl>
			{bill.state !== "paid" && (
				<p className="mt-4 text-muted text-sm">
					{say("Pay by UPI. An admin marks it as paid.")}
				</p>
			)}
		</section>
	);
}
