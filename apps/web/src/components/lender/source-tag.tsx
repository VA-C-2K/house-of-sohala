import { useStore } from "~/store/store";
import type { Lead } from "~/store/types";

export function SourceTag({ lead }: { lead: Lead }) {
	const { say } = useStore();
	return (
		<span className="shrink-0 rounded-sm px-2 py-0.5 text-muted text-sm ring-1 ring-line">
			{say(lead.channel === "Shop" ? "Shop" : "App")}
		</span>
	);
}
