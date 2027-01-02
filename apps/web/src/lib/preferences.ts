import { createContext, useContext } from "react";

export const themes = ["auto", "light", "dark"] as const;
export const people = ["her", "him"] as const;
export const menus = ["closed", "open"] as const;

export type Person = (typeof people)[number];

export type Preferences = {
	theme: (typeof themes)[number];
	person: Person;
	menu: (typeof menus)[number];
};

export function readPreferences(cookies: string): Preferences {
	return {
		theme: themes.find((value) => cookies.includes(`theme=${value}`)) ?? "auto",
		person:
			people.find((value) => cookies.includes(`person=${value}`)) ?? "her",
		menu: menus.find((value) => cookies.includes(`menu=${value}`)) ?? "closed",
	};
}

export function rememberPreferences(changes: Partial<Preferences>) {
	for (const [name, value] of Object.entries(changes)) {
		window.cookieStore?.set({
			name,
			value,
			expires: Date.now() + 365 * 24 * 60 * 60 * 1000,
			sameSite: "lax",
		});
	}
}

type PreferencesContextValue = Preferences & {
	change: (changes: Partial<Preferences>) => void;
};

export const PreferencesContext = createContext<PreferencesContextValue>({
	...readPreferences(""),
	change: () => {},
});

export function usePreferences() {
	return useContext(PreferencesContext);
}
