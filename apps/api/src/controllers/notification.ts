import { alertSchema, apiError, idSchema, maxAlerts } from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { addDays, indiaDay } from "../services/availability";
import { findShownItems } from "../services/catalog";
import { isFree } from "../services/hold";
import { isPiece, pickSize } from "../services/lead";
import type { AppEnv } from "../types";
import { readJson } from "./change";

export async function getNotifications(c: Context<AppEnv>) {
	const { Notification } = c.var.db;
	const userId = c.var.user.id;
	const found = await Notification.findAll({
		where: { userId },
		order: [["createdAt", "DESC"]],
		limit: 50,
	});
	const unread = await Notification.count({
		where: { userId, readAt: null },
	});
	return c.json({
		unread,
		notifications: found.map(({ id, type, body, link, readAt, createdAt }) => ({
			id,
			type,
			body,
			link,
			isRead: readAt !== null,
			createdAt,
		})),
	});
}

export async function readNotifications(c: Context<AppEnv>) {
	await c.var.db.Notification.update(
		{ readAt: new Date() },
		{ where: { userId: c.var.user.id, readAt: null } },
	);
	return c.body(null, 204);
}

export async function getAlerts(c: Context<AppEnv>) {
	const alerts = await c.var.db.NotifyRequest.findAll({
		attributes: ["id", "listingId", "listingSizeId", "eventDate", "days"],
		where: { userId: c.var.user.id, alertedAt: null },
		order: [["eventDate", "ASC"]],
		limit: maxAlerts,
	});
	return c.json(alerts);
}

export async function createAlert(c: Context<AppEnv>) {
	const body = alertSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { listingId, date, days } = body.data;
	if (date < indiaDay()) return c.json(apiError("past_date"), 400);
	const { db, user } = c.var;
	const [listing] = await findShownItems(db, [listingId]);
	if (!listing || !isPiece(listing)) {
		return c.json(apiError("item_not_found"), 404);
	}
	const size = pickSize(listing, body.data.size);
	if (!size) return c.json(apiError("size_missing"), 400);
	if (await isFree(db, size, date, { to: addDays(date, days - 1) })) {
		return c.json(apiError("piece_free"), 409);
	}
	const where = { userId: user.id, alertedAt: null };
	if ((await db.NotifyRequest.count({ where })) >= maxAlerts) {
		return c.json(apiError("alert_limit"), 409);
	}
	const wanted = {
		...where,
		listingId,
		listingSizeId: size.id,
		eventDate: date,
		days,
	};
	const [alert] = await db.NotifyRequest.findOrCreate({
		where: wanted,
		defaults: wanted,
	});
	return c.json({ id: alert.id }, 201);
}

export async function removeAlert(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("alertId"));
	const removed = id.success
		? await c.var.db.NotifyRequest.destroy({
				where: { id: id.data, userId: c.var.user.id },
			})
		: 0;
	if (!removed) return c.json(apiError("not_found"), 404);
	return c.body(null, 204);
}
