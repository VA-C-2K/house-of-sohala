import { useState } from "react";
import { useNavigate } from "react-router";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, type Status } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { useStore } from "~/store/store";
import type { Action } from "~/store/types";

export type ItemActions = {
	name: string;
	hasBookings: boolean;
	isPrivate?: boolean;
	remove: Action;
	hide: Action;
};

type ListingButtonsProps = {
	lang: Lang;
	ready: boolean;
	status: Status;
	error: string;
	item?: ItemActions;
};

export function ListingButtons({
	lang,
	ready,
	status,
	error,
	item,
}: ListingButtonsProps) {
	const { say } = useStore();
	const navigate = useNavigate();
	const [asking, setAsking] = useState(false);
	const listPath = localePath(lang, "/lender/listings");

	return (
		<>
			<Actions>
				{item && (
					<Button onClick={() => setAsking(true)}>
						<Icon name="trash" />
						{say("Delete")}
					</Button>
				)}
				<Button onClick={() => navigate(listPath)}>{say("Cancel")}</Button>
				<Button
					type="submit"
					variant="main"
					disabled={!ready}
					status={status}
					busyText={say("Saving…")}
					doneText={say("Saved")}
				>
					{say("Save item")}
				</Button>
			</Actions>
			<ActionStatus error={error} />
			{asking && item && (
				<DeleteSheet
					item={item}
					onDone={() => navigate(listPath)}
					onClose={() => setAsking(false)}
				/>
			)}
		</>
	);
}

type DeleteSheetProps = {
	item: ItemActions;
	onDone?: () => void;
	onClose: () => void;
};

export function DeleteSheet({ item, onDone, onClose }: DeleteSheetProps) {
	const { say } = useStore();
	const act = useAction();
	const { name, hasBookings, isPrivate, remove, hide } = item;

	function run(action: Action, options?: { toast: boolean; note: string }) {
		act.runThen(
			action,
			() => {
				onClose();
				onDone?.();
			},
			options,
		);
	}

	if (hasBookings) {
		return (
			<Sheet
				title={say("{name} cannot be deleted", { name })}
				text={say(
					isPrivate
						? "It has bookings. Customers already do not see it."
						: "It has bookings. You can hide it from customers.",
				)}
				onClose={onClose}
			>
				<Actions>
					<Button onClick={onClose}>{say("Close")}</Button>
					{!isPrivate && (
						<Button
							variant="main"
							status={act.status}
							busyText={say("Hiding…")}
							doneText={say("Hidden")}
							onClick={() =>
								run(hide, {
									toast: true,
									note: say("{name} hidden", { name }),
								})
							}
						>
							{say("Hide")}
						</Button>
					)}
				</Actions>
				<ActionStatus error={act.error} />
			</Sheet>
		);
	}
	return (
		<Sheet
			title={say("Delete {name}?", { name })}
			text={say(
				"It goes away from your items and from customers. This cannot be undone.",
			)}
			onClose={onClose}
		>
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					status={act.status}
					busyText={say("Deleting…")}
					doneText={say("Deleted")}
					onClick={() => run(remove)}
				>
					<Icon name="trash" />
					{say("Delete")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
