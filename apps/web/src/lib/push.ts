import { type Lang, say } from "~/lib/i18n";
import { noticeTitles } from "~/lib/notice-titles";

const flag = "push";
const json = { "Content-Type": "application/json" };

export function canPush() {
	return (
		"serviceWorker" in navigator &&
		"PushManager" in window &&
		"Notification" in window
	);
}

export function isOnApple() {
	return (
		/iPad|iPhone|iPod/.test(navigator.userAgent) ||
		(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
	);
}

export function isInstalled() {
	return (
		window.matchMedia("(display-mode: standalone)").matches ||
		(navigator as { standalone?: boolean }).standalone === true
	);
}

export function wantsPush() {
	return localStorage.getItem(flag) === "on";
}

export function rememberPush(isOn: boolean) {
	if (isOn) localStorage.setItem(flag, "on");
	else localStorage.removeItem(flag);
}

export async function getKey() {
	try {
		const response = await fetch("/push");
		if (!response.ok) return null;
		const { key } = await response.json<{ key: string | null }>();
		return key;
	} catch {
		return null;
	}
}

export async function getSubscription() {
	const registration = await navigator.serviceWorker.getRegistration();
	return (await registration?.pushManager.getSubscription()) ?? null;
}

function keyBytes(key: string) {
	const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
	const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
	return Uint8Array.from(atob(padded), (letter) => letter.charCodeAt(0));
}

function saveTexts(lang: Lang) {
	const titles = Object.fromEntries(
		Object.entries(noticeTitles).map(([type, title]) => [
			type,
			say(lang, title),
		]),
	);
	return new Promise<void>((resolve, reject) => {
		const open = indexedDB.open("sohala", 1);
		open.onupgradeneeded = () => open.result.createObjectStore("push");
		open.onerror = () => reject(open.error);
		open.onsuccess = () => {
			const save = open.result.transaction("push", "readwrite");
			save.objectStore("push").put({ lang, titles }, "texts");
			save.oncomplete = () => resolve();
			save.onerror = () => reject(save.error);
		};
	});
}

export async function registerDevice(key: string, lang: Lang) {
	const registration = await navigator.serviceWorker.register("/sw.js");
	await navigator.serviceWorker.ready;
	const subscription =
		(await registration.pushManager.getSubscription()) ??
		(await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: keyBytes(key),
		}));
	const response = await fetch("/push", {
		method: "POST",
		headers: json,
		body: JSON.stringify(subscription),
	});
	await saveTexts(lang);
	return response.status;
}

export async function resyncDevice(lang: Lang) {
	if (!canPush() || !wantsPush() || Notification.permission !== "granted") {
		return;
	}
	const key = await getKey();
	if (key) await registerDevice(key, lang).catch(() => undefined);
}

export async function forgetDevice() {
	rememberPush(false);
	if (!canPush()) return;
	try {
		const subscription = await getSubscription();
		if (!subscription) return;
		await fetch("/push", {
			method: "DELETE",
			headers: json,
			body: JSON.stringify({ endpoint: subscription.endpoint }),
		});
		await subscription.unsubscribe();
	} catch {
		return;
	}
}

export async function submitAfterForgetting(
	event: React.FormEvent<HTMLFormElement>,
) {
	event.preventDefault();
	const form = event.currentTarget;
	await forgetDevice();
	form.submit();
}
