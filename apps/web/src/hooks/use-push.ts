import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { langOf } from "~/lib/i18n";
import {
	canPush,
	forgetDevice,
	getKey,
	getSubscription,
	isInstalled,
	isOnApple,
	registerDevice,
	rememberPush,
	wantsPush,
} from "~/lib/push";
import { useSay } from "~/store/store";

export type PushState =
	"checking" | "hidden" | "home-screen" | "blocked" | "off" | "on";

export function usePush() {
	const say = useSay();
	const lang = langOf(useLocation().pathname);
	const [state, setState] = useState<PushState>("checking");
	const [key, setKey] = useState<string | null>(null);
	const [problem, setProblem] = useState("");

	useEffect(() => {
		async function check() {
			const found = await getKey();
			setKey(found);
			if (!found) return setState("hidden");
			if (isOnApple() && !isInstalled()) return setState("home-screen");
			if (!canPush()) return setState("hidden");
			if (Notification.permission === "denied") return setState("blocked");
			const isOn =
				wantsPush() &&
				Notification.permission === "granted" &&
				!!(await getSubscription());
			setState(isOn ? "on" : "off");
		}
		check();
	}, []);

	async function turnOn() {
		setProblem("");
		if (!key) return;
		const permission = await Notification.requestPermission();
		if (permission !== "granted") {
			return setState(permission === "denied" ? "blocked" : "off");
		}
		try {
			const status = await registerDevice(key, lang);
			if (status === 429) {
				return setProblem(say("Too many requests, wait a minute"));
			}
			if (status >= 400) throw new Error(`push ${status}`);
			rememberPush(true);
			setState("on");
		} catch {
			setProblem(say("Notifications did not turn on. Try again."));
		}
	}

	async function turnOff() {
		setProblem("");
		await forgetDevice();
		setState("off");
	}

	return { state, problem, turnOn, turnOff };
}
