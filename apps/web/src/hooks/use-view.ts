import { useEffect } from "react";

type View = { listingId: number } | { lenderId: number };

export function useView(view: View) {
	const body = JSON.stringify(view);
	useEffect(() => {
		fetch("/views", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body,
			keepalive: true,
		}).catch(() => undefined);
	}, [body]);
}
