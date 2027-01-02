import { ActionStatus } from "~/components/ui/action-status";
import { Button } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { usePush } from "~/hooks/use-push";
import { useSay } from "~/store/store";

const notes = {
	"home-screen":
		"To get notifications on iPhone, first add House of Sohala to your Home Screen: tap Share, then Add to Home Screen. Open it from the Home Screen and turn notifications on here.",
	blocked:
		"Notifications are blocked in your browser settings. Allow them there, then come back and turn them on.",
	on: "Notifications are on for this device.",
};

export function NotificationsRow() {
	const say = useSay();
	const { state, problem, turnOn, turnOff } = usePush();
	if (state === "checking" || state === "hidden") return null;
	const note = notes[state as keyof typeof notes];
	return (
		<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-line border-b py-4 last:border-0">
			<span className="flex items-center gap-4">
				<Icon name="bell" />
				{say("Notifications")}
			</span>
			{(state === "on" || state === "off") && (
				<div className="ms-auto">
					<Button onClick={state === "on" ? turnOff : turnOn}>
						{say(
							state === "on"
								? "Turn off notifications"
								: "Turn on notifications",
						)}
					</Button>
				</div>
			)}
			{note && <p className="basis-full text-muted text-sm">{say(note)}</p>}
			<ActionStatus error={problem} />
		</div>
	);
}
