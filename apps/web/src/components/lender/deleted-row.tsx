import { Trash2 } from "lucide-react";
import { ActionStatus } from "~/components/ui/action-status";
import { Button } from "~/components/ui/button";
import { useAction } from "~/hooks/use-action";
import { clock } from "~/store/dates";
import { useStore } from "~/store/store";
import type { Deleted } from "~/store/types";

export function DeletedRow({ item }: { item: Deleted }) {
	const { say } = useStore();
	const act = useAction();
	const until = clock(item.until, say);
	return (
		<li className="flex flex-col gap-2 border-line border-b py-4 text-sm">
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
				<Trash2 aria-hidden className="size-5 shrink-0 text-muted" />
				<div className="min-w-0 grow">
					<b className="line-through decoration-1">{item.name}</b>
					<p className="text-muted">
						{say("Deleted. Gone for good on {date}.", { date: until })}
					</p>
				</div>
				<Button
					status={act.status}
					busyText={say("Bringing back…")}
					doneText={say("Back")}
					onClick={() => act.run({ type: "restore", id: item.id })}
				>
					{say("Undo")}
				</Button>
			</div>
			<ActionStatus error={act.error} />
		</li>
	);
}
