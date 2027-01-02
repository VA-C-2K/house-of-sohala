import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Status } from "~/components/ui/button";
import { useStore } from "~/store/store";
import type { Action } from "~/store/types";

const savedTime = 1500;
const showSavedFor = 900;

type RunOptions = { note?: string; toast?: boolean };

export type Act = ReturnType<typeof useAction>;

export function useAction() {
	const { say, send } = useStore();
	const [status, setStatus] = useState<Status>();
	const [error, setError] = useState("");
	const [note, setNote] = useState("");
	const timers = useRef<number[]>([]);

	useEffect(() => {
		const list = timers.current;
		return () => list.forEach(clearTimeout);
	}, []);

	function later(step: () => void, wait: number) {
		timers.current.push(window.setTimeout(step, wait));
	}

	async function run(
		action: Action,
		{ note, toast: isToast }: RunOptions = {},
	) {
		setStatus("saving");
		setError("");
		setNote("");
		const result = await send(action);
		const lostConnection = result === undefined || !navigator.onLine;
		if (!result || result.refused) {
			setStatus(undefined);
			setError(
				say(
					result?.refused ??
						(lostConnection
							? "Reconnecting. Try again in a moment."
							: "This did not save. Try again."),
				),
			);
			return null;
		}
		setNote([note, ...(result.warnings ?? [])].filter(Boolean).join(" "));
		setStatus("saved");
		later(() => setStatus(undefined), savedTime);
		if (isToast) toast(note);
		return result.state;
	}

	async function runThen(
		action: Action,
		next: () => void,
		options?: RunOptions,
	) {
		const saved = await run(action, options);
		if (saved) later(next, showSavedFor);
		return saved;
	}

	function tell(text: string) {
		setError("");
		setNote(text);
	}

	function fail(text: string) {
		setStatus(undefined);
		setError(text);
	}

	return {
		status,
		error,
		note,
		run,
		runThen,
		fail,
		tell,
	};
}
