import {
	onlineManager,
	QueryClientProvider,
	useMutation,
	useMutationState,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { useLocation } from "react-router";
import type { Lender, Listing } from "~/lib/catalog";
import { type Lang, langOf, plainPath, say as translate } from "~/lib/i18n";
import {
	accountQuery,
	actionMutation,
	createQueryClient,
	refreshTimeFor,
} from "./account-query";
import { dateOf, type Say } from "./dates";
import { withGuess } from "./optimistic";
import type {
	AccountData,
	Action,
	ActionResult,
	SavedData,
	StoreState,
} from "./types";

const saveKey = "sohala-saved-3";

export type StoreStart = {
	account: AccountData;
	saved: SavedData;
	listings: Listing[];
	lenders: Lender[];
};

type Store = {
	state: StoreState;
	say: Say;
	change: (edit: (saved: SavedData) => void) => StoreState;
	send: (
		action: Action,
	) => Promise<(ActionResult & { state: StoreState }) | null | undefined>;
};

const isOnline = () => onlineManager.isOnline();
const isOnlineOnServer = () => true;

const StoreContext = createContext<Store | null>(null);

function savedPart(state: StoreState): SavedData {
	const { date, time, days, distance, distances } = state;
	const { sizes, cart, liked, readNotices } = state;
	return {
		date,
		time,
		days,
		distance,
		distances,
		sizes,
		cart,
		liked,
		readNotices,
	};
}

type StoreProviderProps = {
	start: StoreStart | null;
	lang: Lang;
	children: React.ReactNode;
};

export function StoreProvider({ start, lang, children }: StoreProviderProps) {
	const [client] = useState(createQueryClient);
	return (
		<QueryClientProvider client={client}>
			{start ? (
				<FilledStore start={start} lang={lang}>
					{children}
				</FilledStore>
			) : (
				children
			)}
		</QueryClientProvider>
	);
}

type FilledStoreProps = StoreProviderProps & { start: StoreStart };

function FilledStore({ start, lang, children }: FilledStoreProps) {
	const client = useQueryClient();
	const path = plainPath(useLocation().pathname);
	const { data: confirmed, isError } = useQuery({
		...accountQuery,
		refetchInterval: refreshTimeFor(path),
		initialData: start.account,
	});
	const online = useSyncExternalStore(
		onlineManager.subscribe,
		isOnline,
		isOnlineOnServer,
	);
	const { mutateAsync } = useMutation({
		...actionMutation,
		onMutate: () => client.cancelQueries(accountQuery),
		onSuccess: (result) => {
			if (result.account) {
				client.setQueryData(accountQuery.queryKey, result.account);
			}
		},
	});
	const pending = useMutationState({
		filters: { mutationKey: actionMutation.mutationKey, status: "pending" },
		select: (mutation) => mutation.state.variables as Action,
	});
	const account = useMemo(
		() => pending.reduce(withGuess, confirmed),
		[pending, confirmed],
	);
	const [saved, setSaved] = useState(start.saved);
	const { listings, lenders } = start;
	const offline = isError || !online;
	const state = useMemo<StoreState>(
		() => ({ ...account, ...saved, listings, lenders, offline }),
		[account, saved, listings, lenders, offline],
	);
	const latest = useRef(state);
	latest.current = state;
	const sending = useRef(new Map<string, ReturnType<Store["send"]>>());
	const say = useCallback<Say>(
		(text, values) => translate(lang, text, values),
		[lang],
	);

	const save = useCallback((next: SavedData) => {
		try {
			localStorage.setItem(saveKey, JSON.stringify(next));
		} catch (error) {
			console.error(error);
		}
		setSaved(next);
		latest.current = { ...latest.current, ...next };
		return latest.current;
	}, []);

	useEffect(() => {
		const today = dateOf(latest.current.now);
		const readSaved = (text: string | null) => {
			if (!text) return;
			const found: SavedData = JSON.parse(text);
			const { date, time = "" } = found;
			const liked = found.liked ?? { listings: [], shops: [] };
			setSaved({ ...found, liked, date: date < today ? "" : date, time });
		};
		const readOtherTab = (event: StorageEvent) => {
			if (event.key === saveKey) readSaved(event.newValue);
		};
		try {
			readSaved(localStorage.getItem(saveKey));
		} catch (error) {
			console.error(error);
		}
		addEventListener("storage", readOtherTab);
		return () => removeEventListener("storage", readOtherTab);
	}, []);

	const change = useCallback(
		(edit: (saved: SavedData) => void) => {
			const next = structuredClone(savedPart(latest.current));
			edit(next);
			return save(next);
		},
		[save],
	);

	const run = useCallback(
		async (action: Action) => {
			try {
				const result = await mutateAsync(action);
				latest.current = { ...latest.current, ...result.account };
				return { ...result, state: latest.current };
			} catch (error) {
				if (!(error instanceof TypeError)) return null;
				client.refetchQueries(accountQuery);
				return undefined;
			}
		},
		[client, mutateAsync],
	);

	const send = useCallback(
		(action: Action) => {
			const key = JSON.stringify(action);
			const running = sending.current.get(key);
			if (running) return running;
			const request = run(action).finally(() => sending.current.delete(key));
			sending.current.set(key, request);
			return request;
		},
		[run],
	);

	const store = useMemo(
		() => ({
			state,
			say,
			change,
			send,
		}),
		[state, say, change, send],
	);

	return <StoreContext value={store}>{children}</StoreContext>;
}

export function useSay(): Say {
	const lang = langOf(useLocation().pathname);
	return (text, values) => translate(lang, text, values);
}

export function useMaybeStore() {
	return useContext(StoreContext);
}

export function useStore() {
	const store = useContext(StoreContext);
	if (!store) throw new Error("This page needs the store");
	return store;
}
