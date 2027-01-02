import type { Db, PushSub } from "@sohala/db";
import { generateRequestDetails } from "web-push";
import type { Note } from "./notify";

const maxSends = 20;
const subject = "https://github.com/VA-C-2K/house-of-sohala";

async function send(sub: PushSub, payload: string, keys: VapidKeys) {
	try {
		const { endpoint, headers, body } = generateRequestDetails(sub, payload, {
			vapidDetails: { subject, ...keys },
		});
		const { status } = await fetch(endpoint, {
			method: "POST",
			headers: headers as unknown as Record<string, string>,
			body,
			redirect: "manual",
			signal: AbortSignal.timeout(3000),
		});
		return status === 404 || status === 410 ? sub.endpoint : null;
	} catch (error) {
		console.error(error);
		return null;
	}
}

type VapidKeys = { publicKey: string; privateKey: string };

export async function sendPush(
	{ User }: Db,
	userIds: string[],
	{ type, body, link, values }: Note,
) {
	const publicKey = process.env.VAPID_PUBLIC_KEY;
	const privateKey = process.env.VAPID_PRIVATE_KEY;
	if (!publicKey || !privateKey) return;
	const users = await User.findAll({ where: { id: userIds } });
	const payload = JSON.stringify({
		title: "House of Sohala",
		body,
		link,
		type,
		values,
	});
	const devices = users.flatMap((user) =>
		user.pushSubs.map((sub) => ({ user, sub })),
	);
	const dead = await Promise.all(
		devices
			.slice(0, maxSends)
			.map(({ sub }) => send(sub, payload, { publicKey, privateKey })),
	);
	for (const user of users) {
		const alive = user.pushSubs.filter((sub) => !dead.includes(sub.endpoint));
		if (alive.length < user.pushSubs.length) {
			await user.update({ pushSubs: alive });
		}
	}
}
