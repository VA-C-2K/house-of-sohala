import { bookingTitle } from "~/components/common/booking-facts";
import { Photo } from "~/components/common/photo";
import { Badge, toneFor } from "~/components/ui/badge";
import { Icon } from "~/components/ui/icon";
import { clock, daysBetween, longDate, rangeText } from "~/store/dates";
import { useStore } from "~/store/store";
import type { Lead } from "~/store/types";
import { SourceTag } from "./source-tag";

type LeadRowProps = { lead: Lead; when?: string; onOpen: () => void };

export function LeadRow({ lead, when, onOpen }: LeadRowProps) {
	const { say } = useStore();
	const { status, hold, replyBy, isActive, items } = lead;
	const [first] = items;
	const waiting =
		status === "Waiting" || (status === "New" && hold === "on" && replyBy);
	const backCount = items.filter(({ backOn }) => backOn).length;
	let note = "";
	if (waiting && replyBy) {
		note = say("Reply by {time}", { time: clock(replyBy, say) });
	} else if (hold === "over") note = say("Hold expired");
	else if (isActive && backCount > 0) {
		note = say("{count} of {total} back", {
			count: backCount,
			total: items.length,
		});
	}
	const dates =
		lead.out === lead.back
			? longDate(lead.date, say)
			: rangeText(lead.out, daysOf(lead), say);

	return (
		<button
			type="button"
			onClick={onOpen}
			className="press flex w-full cursor-pointer items-center gap-4 py-4 text-start text-sm"
		>
			<Photo shape="thumb" src={lead.photo} />
			<span className="min-w-0 grow">
				<b className="block">{lead.customer}</b>
				<span className="block text-muted">
					{bookingTitle(lead) || say("Not chosen")}
					{first?.size && `, ${say("size {size}", { size: first.size })}`}
				</span>
				<span className="block text-muted">{when ?? dates}</span>
				{note && <span className="block text-muted">{note}</span>}
				<span className="mt-1 flex flex-wrap items-center gap-2 text-muted">
					<Badge variant={toneFor(status)}>{say(status)}</Badge>
					<SourceTag lead={lead} />
					{lead.ref}
				</span>
			</span>
			<Icon name="next" />
		</button>
	);
}

function daysOf({ out, back }: Lead) {
	return daysBetween(out, back) + 1;
}
