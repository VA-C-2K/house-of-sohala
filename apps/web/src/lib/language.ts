export function setLanguage(lang: string) {
	document.cookie = `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
