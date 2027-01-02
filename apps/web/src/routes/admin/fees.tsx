import { RoleGate } from "~/components/common/role-gate";
import { ActionStatus } from "~/components/ui/action-status";
import { Button } from "~/components/ui/button";
import { useAction } from "~/hooks/use-action";
import { rupees } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { longDate, monthTitle } from "~/store/dates";
import { useStore } from "~/store/store";
import type { Bill } from "~/store/types";
import type { Route } from "./+types/fees";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Fees");

export default function Page() {
	return (
		<RoleGate allow="admin">
			<Fees />
		</RoleGate>
	);
}

function Fees() {
	const { state, say } = useStore();
	const act = useAction();
	const bills = state.admin?.bills ?? [];
	const billsIn = (name: Bill["state"]) =>
		bills.filter((bill) => bill.state === name);
	const totalOf = (list: Bill[]) =>
		rupees(list.reduce((sum, { amount }) => sum + amount, 0));
	const due = billsIn("due");
	const credit = billsIn("credit");
	const hidden = billsIn("hidden");

	const tiles = [
		{ name: "Due", value: totalOf(due) },
		{ name: "In credit", value: totalOf(credit) },
		{ name: "Hidden lenders", value: hidden.length },
	];
	const groups = [
		{
			title: "Hidden until paid",
			list: hidden,
			note: ({ creditEnds }: Bill) =>
				say("Credit ended {date}", { date: longDate(creditEnds, say) }),
		},
		{
			title: "In credit",
			list: credit,
			note: ({ daysLeft }: Bill) =>
				say("{count} days of credit left", { count: daysLeft }),
		},
		{
			title: "Due",
			list: due,
			note: ({ daysLeft }: Bill) =>
				say("Due in {count} days", { count: daysLeft }),
		},
		{
			title: "Paid",
			list: billsIn("paid"),
			note: ({ due }: Bill) =>
				say("Was due {date}", { date: longDate(due, say) }),
		},
	];

	const shown = groups.filter(({ list }) => list.length > 0);

	return (
		<div className="flex flex-col gap-4 px-4 py-4 lg:px-6">
			<h1 className="sr-only">{say("Fees")}</h1>
			<ActionStatus error={act.error} note={act.note} />
			<dl className="grid grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-2">
				{tiles.map(({ name, value }) => (
					<div
						key={name}
						className="flex flex-col justify-between rounded-xl p-4 ring-1 ring-line"
					>
						<dt className="text-muted text-sm">{say(name)}</dt>
						<dd className="font-bold text-lg">{value}</dd>
					</div>
				))}
			</dl>
			<p className="text-muted text-sm">
				{say(
					"Bills are made on the 1st, due on the 10th, in credit until the 25th and hidden from the 26th.",
				)}
			</p>
			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
				{shown.map(({ title, list, note }) => (
					<section key={title}>
						<h2 className="text-lg">{say(title)}</h2>
						<ul>
							{list.map((bill) => (
								<li
									key={bill.id}
									className="flex items-center gap-4 border-line border-b py-4"
								>
									<div className="grow text-sm">
										<b>{bill.lender}</b>
										<p className="text-muted">
											{say("{month} plan", {
												month: monthTitle(bill.month, say),
											})}
											, {rupees(bill.amount)}
										</p>
										<p className="text-muted">{note(bill)}</p>
									</div>
									{bill.state !== "paid" && (
										<Button
											onClick={async () =>
												!!(await act.run(
													{ type: "markPaid", id: bill.id },
													{
														note: say("{name} is paid", { name: bill.lender }),
													},
												))
											}
										>
											{say("Mark as paid")}
										</Button>
									)}
								</li>
							))}
						</ul>
					</section>
				))}
			</div>
		</div>
	);
}
