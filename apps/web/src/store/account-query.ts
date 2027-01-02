import {
	mutationOptions,
	QueryClient,
	queryOptions,
	replaceEqualDeep,
} from "@tanstack/react-query";
import type { AccountData, Action, ActionResult } from "./types";

const stockPages = /^\/(cart$|outfits\/)/;
const workPages = /^\/(lender|admin)/;

export function refreshTimeFor(path: string) {
	if (stockPages.test(path)) return 10_000;
	return workPages.test(path) ? 60_000 : false;
}

export function createQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: { retry: false, staleTime: 10_000 },
			mutations: { networkMode: "always" },
		},
	});
}

async function requestData<Data>(options?: RequestInit) {
	const response = await fetch("/data", options);
	if (!response.ok) throw new Error(`Data failed: ${response.status}`);
	return response.json<Data>();
}

function isOlder(next: unknown, before: unknown) {
	return (next as AccountData).now < ((before as AccountData)?.now ?? 0);
}

export const accountQuery = queryOptions({
	queryKey: ["account"],
	queryFn: ({ signal }) => requestData<AccountData>({ signal }),
	refetchOnWindowFocus: "always",
	refetchOnReconnect: "always",
	structuralSharing: (before, next) =>
		isOlder(next, before) ? before : replaceEqualDeep(before, next),
});

function runAction(action: Action) {
	return requestData<ActionResult>({
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(action),
	});
}

export const actionMutation = mutationOptions({
	mutationKey: ["action"],
	mutationFn: runAction,
	scope: { id: "action" },
});
