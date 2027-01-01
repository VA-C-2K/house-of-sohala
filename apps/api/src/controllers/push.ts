import { Op, type PushSub } from "@sohala/db";
import {
	apiError,
	maxPushDevices,
	pushRemoveSchema,
	pushSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types";
import { readJson } from "./change";

export function getPushKey(c: Context<AppEnv>) {
	return c.json({ key: c.env.VAPID_PUBLIC_KEY ?? null });
}

export async function addDevice(c: Context<AppEnv>) {
	const body = pushSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, user } = c.var;
	const { endpoint } = body.data;
	const others = await db.User.findAll({
		where: {
			id: { [Op.ne]: user.id },
			pushSubs: { [Op.contains]: [{ endpoint }] as PushSub[] },
		},
	});
	for (const other of others) {
		await other.update({
			pushSubs: other.pushSubs.filter((sub) => sub.endpoint !== endpoint),
		});
	}
	const old = user.pushSubs.filter((sub) => sub.endpoint !== endpoint);
	await user.update({
		pushSubs: [body.data, ...old].slice(0, maxPushDevices),
	});
	return c.body(null, 204);
}

export async function removeDevice(c: Context<AppEnv>) {
	const body = pushRemoveSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { user } = c.var;
	await user.update({
		pushSubs: user.pushSubs.filter(
			(sub) => sub.endpoint !== body.data.endpoint,
		),
	});
	return c.body(null, 204);
}
