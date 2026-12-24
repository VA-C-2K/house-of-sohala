export const languages = ["en", "mr", "hi"] as const;

export type Lang = (typeof languages)[number];

export const languageNames: Record<Lang, string> = {
	en: "English",
	mr: "मराठी",
	hi: "हिन्दी",
};

const messages = {
	en: {
		appName: "House of Sohala",
		tagline: "Why own what you wear once?",
		intro: "Wedding outfits, jewellery, feta and makeup artists, in one place.",
		browse: "Browse outfits",
	},
	mr: {
		appName: "House of Sohala",
		tagline: "एकदाच घालायचं, ते विकत का घ्यायचं?",
		intro: "दुकानांचे लग्नाचे कपडे, दागिने, फेटा आणि मेकअप आर्टिस्ट, एकाच ठिकाणी.",
		browse: "कपडे पहा",
	},
	hi: {
		appName: "House of Sohala",
		tagline: "जो एक बार पहनना है, उसे खरीदें क्यों?",
		intro: "नासिक की दुकानों से शादी के कपड़े, गहने, फेटा और मेकअप आर्टिस्ट, एक ही जगह.",
		browse: "कपड़े देखें",
	},
};

export function getLang(param: string | undefined): Lang | null {
	if (param === undefined) return "en";
	if (param === "mr" || param === "hi") return param;
	return null;
}

export function t(lang: Lang) {
	return messages[lang];
}

export function localePath(lang: Lang, to: string) {
	if (lang === "en") return to;
	return to === "/" ? `/${lang}` : `/${lang}${to}`;
}
