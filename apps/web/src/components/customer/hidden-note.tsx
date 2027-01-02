import { useSay } from "~/store/store";

export function HiddenNote() {
	const say = useSay();
	return (
		<p className="mx-4 mb-4 rounded-xl bg-warn p-4 text-warn-text lg:mx-6">
			{say("Not available right now")}
		</p>
	);
}
