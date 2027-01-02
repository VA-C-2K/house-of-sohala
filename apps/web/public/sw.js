self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
	event.waitUntil(self.clients.claim()),
);

function readTexts() {
	return new Promise((resolve) => {
		const open = indexedDB.open("sohala", 1);
		open.onupgradeneeded = () => open.result.createObjectStore("push");
		open.onerror = () => resolve(null);
		open.onsuccess = () => {
			const get = open.result
				.transaction("push")
				.objectStore("push")
				.get("texts");
			get.onsuccess = () => resolve(get.result ?? null);
			get.onerror = () => resolve(null);
		};
	});
}

function pathFor({ link, type }, lang) {
	const [kind, target] = (link ?? "").split("/");
	const prefix = lang === "en" ? "" : `/${lang}`;
	if (kind === "lead") return `/open/${target}?lang=${lang}`;
	if (kind === "listing") return `${prefix}/outfits/${target}`;
	if (kind === "plan") return `${prefix}/lender/plan`;
	if (type === "lender_approved" || type === "lender_rejected") {
		return `${prefix}/lender`;
	}
	return prefix || "/";
}

async function show(event) {
	let data = {};
	try {
		data = event.data.json();
	} catch {
		data = { body: event.data ? event.data.text() : "" };
	}
	const texts = await readTexts().catch(() => null);
	const values = data.values ?? {};
	const title = texts?.titles?.[data.type];
	const detail = [
		values.ref ?? values.name ?? (values.amount ? `₹${values.amount}` : ""),
		values.date,
	]
		.filter(Boolean)
		.join(", ");
	const body = title
		? detail
			? `${title}: ${detail}`
			: title
		: (data.body ?? "");
	await self.registration.showNotification(data.title || "House of Sohala", {
		body,
		icon: "/icon-192.png",
		data: {
			link: data.link ?? null,
			type: data.type ?? "",
			lang: texts?.lang ?? "en",
		},
	});
}

self.addEventListener("push", (event) => event.waitUntil(show(event)));

async function open(notification) {
	const { lang, ...target } = notification.data;
	const url = pathFor(target, lang);
	const windows = await self.clients.matchAll({
		type: "window",
		includeUncontrolled: true,
	});
	const found = windows[0];
	if (found) {
		await found.focus();
		return found.navigate(url);
	}
	return self.clients.openWindow(url);
}

self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	event.waitUntil(open(event.notification));
});
