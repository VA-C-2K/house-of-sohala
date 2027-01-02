import { Photo } from "~/components/common/photo";
import { ActionStatus } from "~/components/ui/action-status";
import { Badge } from "~/components/ui/badge";
import { Actions, Button } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { type Act, useAction } from "~/hooks/use-action";
import { dateOf, shortDate } from "~/store/dates";
import { isOverdue } from "~/store/register";
import { useStore } from "~/store/store";
import type { BookingItem, Lead } from "~/store/types";
import { SourceTag } from "./source-tag";

type ItemMovesProps = { lead: Lead; items?: BookingItem[]; act?: Act };

export function ItemMoves({ lead, items = lead.items, act }: ItemMovesProps) {
	const { state, say } = useStore();
	const own = useAction();
	const moves = act ?? own;
	const today = dateOf(state.now);
	const { ref } = lead;

	function noteFor(item: BookingItem) {
		const date = (day: string) => ({ date: shortDate(day, say) });
		if (item.backOn) return say("Came back {date}", date(item.backOn));
		if (item.outOn) return say("Comes back {date}", date(lead.back));
		return say("Goes out {date}", date(lead.out));
	}

	return (
		<>
			<ul>
				{items.map((item) => {
					const index = lead.items.indexOf(item);
					const listing = state.lender?.listings.find(
						({ id }) => id === item.listingId,
					);
					const to = item.outOn ? "back" : "out";
					return (
						<li
							key={index}
							className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 text-sm"
						>
							<div className="flex min-w-40 flex-1 items-center gap-4">
								<Photo shape="mini" src={listing?.photos[0]} />
								<div className="min-w-0">
									<b>{item.name}</b>
									<p className="text-muted">
										{[
											item.size && say("Size {size}", { size: item.size }),
											listing?.code,
										]
											.filter(Boolean)
											.join(", ")}
									</p>
									{isOverdue(lead, item, today) ? (
										<Badge variant="bad">
											{say("Due {date}", { date: shortDate(lead.back, say) })}
										</Badge>
									) : (
										<p className="text-muted">{noteFor(item)}</p>
									)}
								</div>
							</div>
							{item.backOn ? (
								<span className="flex items-center gap-2 text-good-text">
									<Icon name="check" />
									{say("Returned")}
								</span>
							) : (
								<Button
									variant="main"
									className="ms-auto"
									onClick={async () => {
										const done = await moves.run(
											{
												type: "move",
												ref,
												items: item.id === undefined ? [] : [item.id],
												to,
											},
											{
												note: say(
													to === "out"
														? "{name} marked as given out"
														: "{name} marked as returned",
													{ name: item.name },
												),
											},
										);
										return !!done;
									}}
								>
									{say(to === "out" ? "Given out" : "Returned")}
								</Button>
							)}
						</li>
					);
				})}
			</ul>
			{!act && <ActionStatus error={own.error} note={own.note} />}
		</>
	);
}

export function MarkAllReturned({ lead, act }: { lead: Lead; act?: Act }) {
	const { say } = useStore();
	const own = useAction();
	const moves = act ?? own;
	const items = lead.items.flatMap(({ id, outOn, backOn }) =>
		id !== undefined && outOn && !backOn ? [id] : [],
	);
	if (items.length < 2) return null;
	return (
		<>
			<Actions>
				<Button
					onClick={async () => {
						const done = await moves.run(
							{ type: "move", ref: lead.ref, items, to: "back" },
							{ note: say("All items marked as returned") },
						);
						return !!done;
					}}
				>
					{say("Mark all returned")}
				</Button>
			</Actions>
			{!act && <ActionStatus error={own.error} note={own.note} />}
		</>
	);
}

type BookingMovesProps = {
	lead: Lead;
	items: BookingItem[];
	act: Act;
	onOpen: () => void;
};

export function BookingMoves({ lead, items, act, onOpen }: BookingMovesProps) {
	const { say } = useStore();
	const backCount = lead.items.filter(({ backOn }) => backOn).length;
	return (
		<li className="border-line border-b py-4">
			<button
				type="button"
				onClick={onOpen}
				className="press flex min-h-12 w-full cursor-pointer items-center gap-2 text-start"
			>
				<b className="min-w-0">{lead.customer}</b>
				<SourceTag lead={lead} />
				<span className="grow text-end text-muted text-sm">
					{backCount > 0 &&
						say("{count} of {total} back", {
							count: backCount,
							total: lead.items.length,
						})}
				</span>
				<Icon name="next" />
			</button>
			<ItemMoves lead={lead} items={items} act={act} />
			<MarkAllReturned lead={lead} act={act} />
		</li>
	);
}
