import { useState } from "react";
import { ActionStatus } from "~/components/ui/action-status";
import {
	Actions,
	Button,
	buttonVariants,
	Spinner,
} from "~/components/ui/button";
import { NoteField, SelectField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAction } from "~/hooks/use-action";
import { photoFrom, photoProblem } from "~/lib/photo";
import { useStore } from "~/store/store";

const proofSide = 1200;

const reasons = {
	customer: [
		"Wedding date changed",
		"Found another option",
		"Item is not as shown",
		"Family emergency",
		"Other",
	],
	lender: [
		"Item is damaged",
		"Booked twice by mistake",
		"Customer is not replying",
		"Emergency",
		"Other",
	],
};

type CancelBookingProps = {
	bookingRef: string;
	by: "customer" | "lender";
	onClose: () => void;
};

export function CancelBooking({ bookingRef, by, onClose }: CancelBookingProps) {
	const { say } = useStore();
	const act = useAction();
	const [adding, setAdding] = useState(false);
	const [reason, setReason] = useState("");
	const [note, setNote] = useState("");
	const [proof, setProof] = useState("");

	async function addProof(files: FileList | null) {
		if (!files?.[0]) return;
		setAdding(true);
		try {
			setProof(await photoFrom(files[0], proofSide));
		} catch (problem) {
			act.fail(photoProblem(problem, say));
		} finally {
			setAdding(false);
		}
	}

	async function cancel() {
		const next = await act.run({
			type: "cancelBooking",
			ref: bookingRef,
			reason,
			note,
			proof,
		});
		return next ? onClose : undefined;
	}

	return (
		<Sheet
			title={say("Cancel this booking?")}
			text={say(
				"An admin checks the reason. Only the admin sees your note and proof.",
			)}
			onClose={onClose}
		>
			<SelectField
				label={say("Reason")}
				value={reason}
				options={[
					{ value: "", text: say("Choose a reason"), disabled: true },
					...reasons[by].map((text) => ({ value: text, text: say(text) })),
				]}
				onChange={setReason}
			/>
			<NoteField
				label={say("Note")}
				value={note}
				limit={300}
				onChange={setNote}
			/>
			<label
				className={`${buttonVariants({ variant: "plain" })} relative self-end`}
			>
				{adding ? <Spinner /> : <Icon name={proof ? "check" : "upload"} />}
				{say(
					adding ? "Adding…" : proof ? "Proof added" : "Add a photo as proof",
				)}
				<input
					type="file"
					accept="image/*"
					onChange={(event) => addProof(event.target.files)}
					className="absolute inset-0 cursor-pointer opacity-0"
				/>
			</label>
			<Actions>
				<Button onClick={onClose}>{say("Keep booking")}</Button>
				<Button variant="main" hold disabled={!reason} onClick={cancel}>
					{say("Hold to cancel booking")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
