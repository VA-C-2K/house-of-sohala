import type { ArtistAvailability, ListingAvailability } from "@sohala/shared";
import { queryOptions } from "@tanstack/react-query";

const live = {
	staleTime: 0,
	gcTime: 0,
	refetchInterval: 10_000,
	refetchOnWindowFocus: "always",
	refetchOnReconnect: "always",
} as const;

async function read<Data>(path: string, signal: AbortSignal) {
	const response = await fetch(path, { signal });
	if (response.status === 400) return null;
	if (!response.ok) throw new Error(`Availability: ${response.status}`);
	return response.json<Data>();
}

export function itemAvailability(id: number, date: string, days: number) {
	const query = new URLSearchParams({
		listingIds: String(id),
		date,
		days: String(days),
	});
	return queryOptions({
		...live,
		queryKey: ["availability", id, date, days],
		queryFn: ({ signal }) =>
			read<ListingAvailability[]>(`/availability?${query}`, signal),
		enabled: !!date,
	});
}

export function artistAvailability(id: number, date: string, time: string) {
	const query = new URLSearchParams({ date, time });
	return queryOptions({
		...live,
		queryKey: ["availability", id, date, time],
		queryFn: ({ signal }) =>
			read<ArtistAvailability>(`/availability/${id}?${query}`, signal),
		enabled: !!date && !!time,
	});
}
