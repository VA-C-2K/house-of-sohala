import { useState } from "react";
import {
	isRouteErrorResponse,
	Link,
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
	useLocation,
	useRouteLoaderData,
} from "react-router";
import type { Route } from "./+types/root";
import { buttonVariants } from "./components/ui/button";
import { langOf, localePath, t } from "./lib/i18n";
import {
	type Preferences,
	PreferencesContext,
	readPreferences,
	rememberPreferences,
} from "./lib/preferences";
import "./styles/app.css";

export function loader({ request }: Route.LoaderArgs) {
	return readPreferences(request.headers.get("Cookie") ?? "");
}

export function Layout({ children }: { children: React.ReactNode }) {
	const lang = langOf(useLocation().pathname);
	const saved = useRouteLoaderData<typeof loader>("root");
	const [preferences, setPreferences] = useState(saved ?? readPreferences(""));

	function change(changes: Partial<Preferences>) {
		setPreferences({ ...preferences, ...changes });
		rememberPreferences(changes);
	}

	const { theme } = preferences;
	return (
		<html lang={lang} data-theme={theme}>
			<head>
				<meta charSet="utf-8" />
				<meta
					name="viewport"
					content="width=device-width, initial-scale=1, viewport-fit=cover"
				/>
				{theme === "auto" && (
					<meta
						name="theme-color"
						media="(prefers-color-scheme: dark)"
						content="#4a202b"
					/>
				)}
				<meta
					name="theme-color"
					content={theme === "dark" ? "#4a202b" : "#7a122e"}
				/>
				<link rel="icon" href="/favicon.ico" sizes="48x48" />
				<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
				<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
				<link rel="manifest" href="/manifest.webmanifest" />
				<Meta />
				<Links />
			</head>
			<body>
				<PreferencesContext value={{ ...preferences, change }}>
					{children}
				</PreferencesContext>
				<ScrollRestoration />
				<Scripts />
			</body>
		</html>
	);
}

export default function App() {
	return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	const lang = langOf(useLocation().pathname);
	const text = t(lang);
	const missing = isRouteErrorResponse(error) && error.status === 404;
	const message = missing ? text.notFound : text.somethingWrong;

	return (
		<main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-24">
			<title>{message}</title>
			<h1 className="text-xl">{message}</h1>
			<div className="flex justify-end">
				<Link
					to={localePath(lang, "/")}
					reloadDocument
					className={buttonVariants({ variant: "main" })}
				>
					{text.goHome}
				</Link>
			</div>
		</main>
	);
}
