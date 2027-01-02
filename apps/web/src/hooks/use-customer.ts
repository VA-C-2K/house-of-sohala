import type { CartItem, Me } from "@sohala/shared";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";

export const skipped = {
	unavailable: "This item is not available",
	full: "Not free on these dates",
	busy: "The artist is busy at this time",
	already_sent: "You already sent this enquiry",
	hold_limit: "You have too many items on hold",
} as const;

export type Problem = { code?: string; message?: string };

export const profileQuery = queryOptions({
	queryKey: ["profile"],
	queryFn: async () => {
		const response = await fetch("/me/profile");
		return response.ok ? response.json<Me>() : null;
	},
	staleTime: 60_000,
});

export function send(what: string, method: string, body?: unknown, id = "") {
	return fetch(`/me/${what}${id && `?id=${id}`}`, {
		method,
		headers: { "Content-Type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

export async function problemOf(response: Response) {
	const data = await response.json<Problem>().catch(() => ({}) as Problem);
	return data.message ?? "This did not work. Try again.";
}

export function useProfile() {
	const client = useQueryClient();
	const { data } = useQuery(profileQuery);

	async function save(body: { phone?: string; cart?: CartItem[] }) {
		const response = await send("profile", "PATCH", body);
		if (!response.ok) return problemOf(response);
		client.setQueryData(profileQuery.queryKey, await response.json<Me>());
		return "";
	}

	return { me: data, save };
}
