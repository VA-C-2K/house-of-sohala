import { rupees } from "~/lib/i18n";
import { hourText, longDate } from "~/store/dates";
import { isService, listingOf, needsSize } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Booking, Lead } from "~/store/types";

export function bookingTitle(booking: Pick<Booking, "items">) {
	const [first, ...rest] = booking.items;
	if (!first) return "";
	return rest.length > 0 ? `${first.name} + ${rest.length}` : first.name;
}

type Facts = Pick<
	Booking,
	"ref" | "category" | "items" | "date" | "days" | "channel" | "price"
> &
	Partial<Pick<Lead, "time" | "out" | "back" | "phone" | "addedBy">>;

type BookingFactsProps = { booking: Facts; forLender?: boolean };

export function BookingFacts({ booking, forLender }: BookingFactsProps) {
	const { state, say } = useStore();
	const service = isService(booking.category);
	const { time, out, back, phone, addedBy } = booking;
	const fromApp = booking.channel !== "Shop";
	const sized = booking.items.filter(
		(item) => item.size || needsSize(listingOf(state, item.listingId)),
	);
	const facts: [string, string][] = [
		[say("Ref"), booking.ref],
		[
			say(service ? "Package" : "Item"),
			booking.items.map((item) => item.name).join(", ") || say("Not chosen"),
		],
	];
	if (sized.length > 0) {
		facts.push([
			say("Size"),
			sized.map((item) => item.size ?? say("Not chosen")).join(", "),
		]);
	}
	if (phone) facts.push([say("Phone"), phone]);
	if (fromApp) facts.push([say("Event date"), longDate(booking.date, say)]);
	if (fromApp && time) facts.push([say("Time"), hourText(time)]);
	if (forLender && !service && out && back) {
		facts.push([say("Goes out"), longDate(out, say)]);
		facts.push([say("Comes back"), longDate(back, say)]);
	} else if (!service) {
		facts.push([
			say("Days"),
			say(booking.days === 1 ? "1 day" : "{count} days", {
				count: booking.days,
			}),
		]);
	}
	if (fromApp) facts.push([say("Channel"), say(booking.channel)]);
	if (addedBy) facts.push([say("Added by"), addedBy]);
	if (booking.price > 0) {
		facts.push([say("Amount"), rupees(booking.price)]);
	}
	return (
		<dl className="facts">
			{facts.map(([name, value]) => (
				<div key={name} className="contents">
					<dt>{name}</dt>
					<dd>{value}</dd>
				</div>
			))}
		</dl>
	);
}
