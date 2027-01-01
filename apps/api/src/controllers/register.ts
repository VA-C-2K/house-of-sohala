import {
	apiError,
	closedDaySchema,
	idSchema,
	itemMoveSchema,
	maxBookingDays,
	type Register,
	registerSchema,
	shopBookingSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { addDays, indiaDay } from "../services/availability";
import { toLenderLead } from "../services/lead";
import {
	cancelShopBooking,
	findRegister,
	moveItem,
	saveShopBooking,
	setClosedDay,
} from "../services/register";
import type { AppEnv } from "../types";
import { change, readJson } from "./change";
import { replyLead } from "./lender-lead";

export async function getRegister(c: Context<AppEnv>) {
	const query = registerSchema.safeParse(c.req.query());
	if (!query.success) {
		return c.json(apiError("invalid", z.prettifyError(query.error)), 400);
	}
	const from = query.data.from ?? indiaDay();
	const to = query.data.to ?? from;
	if (to < from || to > addDays(from, maxBookingDays)) {
		return c.json(apiError("range_too_long"), 400);
	}
	const { db, member } = c.var;
	const found = await findRegister(db, member.lenderId, from, to);
	return c.json<Register>({
		bookings: found.bookings.map(toLenderLead),
		closedDays: found.closedDays,
	});
}

export async function addBooking(c: Context<AppEnv>) {
	const body = shopBookingSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, member, user } = c.var;
	const saved = await saveShopBooking(
		db,
		member.lenderId,
		user.id,
		null,
		body.data,
	);
	if (saved === null) return c.json(apiError("not_found"), 404);
	if (typeof saved === "string") return c.json(apiError(saved), 409);
	return replyLead(c, 201)(saved, saved.id);
}

export async function editBooking(c: Context<AppEnv>) {
	const { db, member, user } = c.var;
	return change(
		c,
		"leadId",
		shopBookingSchema,
		await readJson(c),
		(id, data) => saveShopBooking(db, member.lenderId, user.id, id, data),
		replyLead(c),
	);
}

export async function cancelBooking(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(
		c,
		"leadId",
		z.object({}),
		{},
		(id) => cancelShopBooking(db, member.lenderId, id),
		replyLead(c),
	);
}

export async function updateItem(c: Context<AppEnv>) {
	const { db, member } = c.var;
	const itemId = idSchema.safeParse(c.req.param("itemId"));
	if (!itemId.success) return c.json(apiError("not_found"), 404);
	return change(
		c,
		"leadId",
		itemMoveSchema,
		await readJson(c),
		(id, { action }) => moveItem(db, member.lenderId, id, itemId.data, action),
		replyLead(c),
	);
}

export async function closeDay(c: Context<AppEnv>) {
	const body = closedDaySchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, member } = c.var;
	const { date, closed } = body.data;
	const saved = await setClosedDay(db, member.lenderId, date, closed);
	if (typeof saved === "string") return c.json(apiError(saved), 409);
	return c.json(saved);
}
