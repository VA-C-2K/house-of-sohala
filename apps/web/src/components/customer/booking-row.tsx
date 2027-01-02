import { bookingTitle } from "~/components/common/booking-facts";
import { Photo } from "~/components/common/photo";
import { Badge, toneFor } from "~/components/ui/badge";
import { Icon } from "~/components/ui/icon";
import { clock, longDate } from "~/store/dates";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Booking } from "~/store/types";

type BookingRowProps = { booking: Booking; onOpen: () => void };

export function BookingRow({ booking, onOpen }: BookingRowProps) {
	const { say } = useStore();
	const { status, hold, replyBy } = booking;
	const [first] = booking.items;
	const waiting =
		status === "Waiting" || (status === "New" && hold === "on" && replyBy);
	let note = "";
	if (waiting && replyBy) {
		note = say(
			isService(booking.category)
				? "Waiting for the artist, reply by {time}"
				: "Waiting for the shop, reply by {time}",
			{ time: clock(replyBy, say) },
		);
	} else if (hold === "over" && !booking.question) note = say("Hold expired");

	return (
		<button
			type="button"
			onClick={onOpen}
			className="press flex w-full cursor-pointer items-center gap-4 py-4 text-start text-sm"
		>
			<Photo shape="thumb" src={booking.photo} />
			<span className="min-w-0 grow">
				<b className="block">{booking.lenderName}</b>
				<span className="block text-muted">
					{bookingTitle(booking)}
					{first?.size && `, ${say("size {size}", { size: first.size })}`}
				</span>
				<span className="block text-muted">{longDate(booking.date, say)}</span>
				{note && <span className="block text-muted">{note}</span>}
				<span className="mt-1 flex flex-wrap items-center gap-2 text-muted">
					<Badge variant={toneFor(status)}>{say(status)}</Badge>
					{booking.ref}
				</span>
			</span>
			<Icon name="next" />
		</button>
	);
}
