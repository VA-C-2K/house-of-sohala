import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";

const phoneKey = "sohala-likes";
const headers = { "Content-Type": "application/json" };

export type LikeKind = "listing" | "business";
type Ids = { listings: number[]; businesses: number[] };
type Found = Ids & { signedIn: boolean };

const nothing: Found = { signedIn: false, listings: [], businesses: [] };

function readPhone(): Ids {
	try {
		return {
			...nothing,
			...JSON.parse(localStorage.getItem(phoneKey) ?? "{}"),
		};
	} catch {
		return nothing;
	}
}

function writePhone({ listings, businesses }: Ids) {
	try {
		localStorage.setItem(phoneKey, JSON.stringify({ listings, businesses }));
	} catch (error) {
		console.error(error);
	}
}

async function loadLikes(): Promise<Found> {
	const found = await (await fetch("/likes")).json<Found>();
	if (!found.signedIn) return { ...readPhone(), signedIn: false };
	const phone = readPhone();
	const likes = [
		...phone.listings.map((id) => ({ kind: "listing", id })),
		...phone.businesses.map((id) => ({ kind: "business", id })),
	];
	if (likes.length === 0) return found;
	const merged = await fetch("/likes", {
		method: "PUT",
		headers,
		body: JSON.stringify({ likes }),
	});
	if (!merged.ok) return found;
	try {
		localStorage.removeItem(phoneKey);
	} catch (error) {
		console.error(error);
	}
	return merged.json<Found>();
}

const likesQuery = queryOptions({
	queryKey: ["likes"],
	queryFn: loadLikes,
	staleTime: 60_000,
});

export function useLikes() {
	const client = useQueryClient();
	const { data = nothing, isSuccess } = useQuery(likesQuery);

	async function toggle(kind: LikeKind, id: number) {
		const now = client.getQueryData(likesQuery.queryKey) ?? nothing;
		const field = kind === "listing" ? "listings" : "businesses";
		const isLiked = now[field].includes(id);
		const next = {
			...now,
			[field]: isLiked
				? now[field].filter((item) => item !== id)
				: [...now[field], id],
		};
		client.setQueryData(likesQuery.queryKey, next);
		if (!now.signedIn) {
			writePhone(next);
			return;
		}
		const response = await fetch("/likes", {
			method: isLiked ? "DELETE" : "POST",
			headers,
			body: JSON.stringify({ kind, id }),
		}).catch(() => null);
		if (!response?.ok) client.invalidateQueries(likesQuery);
	}

	return { ...data, isLoaded: isSuccess, toggle };
}

export function useSignedIn() {
	return useQuery(likesQuery).data?.signedIn ?? false;
}
