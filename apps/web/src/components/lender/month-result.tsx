import { rupees } from "~/lib/i18n";
import { monthTitle } from "~/store/dates";
import { useStore } from "~/store/store";

export function MonthResult() {
	const { state, say } = useStore();
	const result = state.lender?.plan?.result;
	if (!result) return null;
	const { month, views, contacts, bookings, value } = result;
	const counts = [
		{ name: "Views", count: views.toLocaleString("en-IN") },
		{ name: "Contacts", count: contacts },
		{ name: "App bookings", count: bookings },
		{ name: "Value of app bookings", count: rupees(value) },
	];
	return (
		<section>
			<h2 className="text-lg">
				{say("What the app brought in {month}", {
					month: monthTitle(month, say),
				})}
			</h2>
			<dl className="mt-2 grid grid-cols-2 gap-2">
				{counts.map(({ name, count }) => (
					<div
						key={name}
						className="flex flex-col justify-between rounded-xl p-4 ring-1 ring-line"
					>
						<dt className="text-muted text-sm">{say(name)}</dt>
						<dd className="font-bold text-lg">{count}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
