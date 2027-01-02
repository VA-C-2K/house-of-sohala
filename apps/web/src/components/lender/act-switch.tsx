import { ActionStatus } from "~/components/ui/action-status";
import { Switch } from "~/components/ui/switch";
import { useAction } from "~/hooks/use-action";
import type { Action } from "~/store/types";

type ActSwitchProps = {
	label: string;
	on: boolean;
	disabled?: boolean;
	actionFor: (on: boolean) => Action;
	noteFor: (on: boolean) => string;
	children: React.ReactNode;
};

export function ActSwitch({
	label,
	on,
	disabled,
	actionFor,
	noteFor,
	children,
}: ActSwitchProps) {
	const act = useAction();
	return (
		<>
			<Switch
				label={label}
				on={on}
				disabled={disabled}
				className="justify-between"
				onChange={(next) => act.run(actionFor(next), { note: noteFor(next) })}
			>
				{children}
			</Switch>
			<ActionStatus error={act.error} note={act.note} status={act.status} />
		</>
	);
}
