import { useEffect } from "react";
import { useLocation } from "react-router";
import { langOf } from "~/lib/i18n";
import { resyncDevice } from "~/lib/push";

export function PushSync() {
	const lang = langOf(useLocation().pathname);
	useEffect(() => {
		resyncDevice(lang);
	}, [lang]);
	return null;
}
