import { useEffect, useLayoutEffect, useRef } from "react";
import {
	Outlet,
	type ShouldRevalidateFunctionArgs,
	useLocation,
	useNavigation,
} from "react-router";
import { Header } from "~/components/common/header";
import { Loading } from "~/components/common/loading";
import {
	areaFor,
	Navigation,
	tabIndexFor,
	tabsFor,
} from "~/components/common/navigation";
import { PushSync } from "~/components/common/push-sync";
import { Toaster } from "~/components/ui/toaster";
import { useSwipe } from "~/hooks/use-swipe";
import { getStoreStart } from "~/lib/api.server";
import { getLang, localePath, plainPath } from "~/lib/i18n";
import { StoreProvider } from "~/store/store";
import type { Route } from "./+types/layout";

function workAreaOf(pathname: string) {
	const path = plainPath(pathname.replace(/\.data$/, ""));
	const area = areaFor(path);
	if (area !== "customer") return area;
	if (path.startsWith("/bookings")) return "bookings";
	return path.startsWith("/list-your-shop") ? "sign-up" : null;
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const lang = getLang(params.lang);
	if (!lang) throw new Response("Not found", { status: 404 });
	const isWorkPage = !!workAreaOf(new URL(request.url).pathname);
	return { lang, start: await getStoreStart(request, context, isWorkPage) };
}

export function shouldRevalidate({
	currentUrl,
	nextUrl,
	currentParams,
	nextParams,
}: ShouldRevalidateFunctionArgs) {
	return (
		workAreaOf(currentUrl.pathname) !== workAreaOf(nextUrl.pathname) ||
		currentParams.lang !== nextParams.lang
	);
}

function moveFor(from: string, to: string, isBack: boolean) {
	const area = areaFor(from);
	if (areaFor(to) !== area) return "curtain";
	const tabs = tabsFor(area);
	const fromTab = tabIndexFor(tabs, from);
	const toTab = tabIndexFor(tabs, to);
	if (fromTab !== toTab) return toTab > fromTab ? "next" : "back";
	if ([from, to].some((path) => path.startsWith("/outfits/"))) return "open";
	return isBack || tabs.some((tab) => tab.path === to) ? "back" : "next";
}

export default function Layout({ loaderData }: Route.ComponentProps) {
	const { lang, start } = loaderData;
	const path = plainPath(useLocation().pathname);
	const area = areaFor(path);
	const tabs = tabsFor(area);
	const current = tabIndexFor(tabs, path);
	const target = useNavigation().location;
	const targetPath = target ? plainPath(target.pathname) : path;
	const onTab = tabs.some((tab) => tab.path === path);
	const page = useRef(0);

	useEffect(() => {
		page.current = window.history.state?.idx ?? 0;
	});

	useLayoutEffect(() => {
		if (targetPath === path) return;
		const isBack = (window.history.state?.idx ?? 0) < page.current;
		document.documentElement.dataset.move = moveFor(path, targetPath, isBack);
	}, [targetPath, path]);

	const pathAt = (index: number) =>
		tabs[index] && onTab ? localePath(lang, tabs[index].path) : null;
	const swipe = useSwipe(pathAt(current - 1), pathAt(current + 1));

	return (
		<StoreProvider start={start} lang={lang}>
			<div id="screen">
				<Header lang={lang} area={area} />
				<div className="lg:grid lg:grid-cols-[auto_minmax(0,1fr)]">
					<Navigation lang={lang} area={area} current={current} />
					<main
						key={`${area}-${current}`}
						className="relative min-h-[calc(100svh-4.5rem)] lg:min-h-[calc(100svh-4rem)] touch-pan-y bg-page pb-24 [view-transition-name:page] lg:pb-6"
						{...swipe}
					>
						<Loading lang={lang} />
						<Outlet />
					</main>
				</div>
			</div>
			<div className="curtain pointer-events-none fixed inset-0 z-50" />
			{start && <Toaster />}
			<PushSync />
		</StoreProvider>
	);
}
