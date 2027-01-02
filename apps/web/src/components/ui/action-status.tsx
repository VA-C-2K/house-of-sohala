import { CircleAlert, Info } from "lucide-react";
import { useSay } from "~/store/store";
import { type Status, StatusIcon } from "./button";

type ActionStatusProps = {
	error?: string;
	note?: string;
	status?: Status;
};

export function ActionStatus({ error, note, status }: ActionStatusProps) {
	const say = useSay();
	const hasStatus = !!status || !!note;
	return (
		<>
			<p
				role="alert"
				className="flex items-start gap-2 text-bad-text text-sm empty:hidden"
			>
				{error && (
					<>
						<CircleAlert aria-hidden className="size-5 shrink-0" />
						{error}
					</>
				)}
			</p>
			<div
				role="status"
				className="flex flex-wrap items-center justify-end gap-2 text-muted text-sm empty:hidden"
			>
				{hasStatus && (
					<>
						{status ? (
							<span className="flex items-center gap-2">
								<StatusIcon status={status} />
								{say(status === "saving" ? "Saving…" : "Saved")}
							</span>
						) : (
							note && <Info aria-hidden className="size-5 shrink-0" />
						)}
						{note && <span className="grow">{note}</span>}
					</>
				)}
			</div>
		</>
	);
}
