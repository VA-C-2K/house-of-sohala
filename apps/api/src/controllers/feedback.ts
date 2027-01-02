import {
	type AdminFeedback,
	apiError,
	feedbackSchema,
	idSchema,
	maxFeedbackPhotos,
	type PublicFeedback,
	photoLimitBytes,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import {
	findReported,
	removePhotos,
	reportFeedback,
	saveFeedback,
} from "../services/feedback";
import { photoType } from "../services/photo";
import type { AppEnv } from "../types";

export async function createFeedback(c: Context<AppEnv>) {
	const form = await c.req
		.parseBody({ all: true })
		.catch(() => ({}) as Record<string, string | File | (string | File)[]>);
	const body = feedbackSchema.safeParse(form);
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const sent = [form.photo ?? []].flat();
	if (sent.length > maxFeedbackPhotos) return c.json(apiError("invalid"), 400);
	const files = [];
	for (const photo of sent) {
		if (!(photo instanceof File)) {
			return c.json(apiError("photo_missing"), 400);
		}
		if (photo.size > photoLimitBytes) {
			return c.json(apiError("photo_too_large"), 413);
		}
		const bytes = await photo.arrayBuffer();
		const contentType = photoType(new Uint8Array(bytes));
		if (!contentType) return c.json(apiError("photo_type"), 400);
		files.push({ bytes, contentType });
	}
	const { db, user } = c.var;
	const saved = await saveFeedback(db, c.env.PHOTOS, user, body.data, files);
	if (typeof saved !== "string") return c.json<PublicFeedback>(saved, 201);
	const isMissing = saved === "item_not_found" || saved === "shop_not_found";
	return c.json(apiError(saved), isMissing ? 404 : 409);
}

export async function addReport(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("feedbackId"));
	const { db, user } = c.var;
	if (!id.success || !(await reportFeedback(db, id.data, user.id))) {
		return c.json(apiError("feedback_not_found"), 404);
	}
	return c.body(null, 204);
}

export async function getReported(c: Context<AppEnv>) {
	return c.json<AdminFeedback[]>(await findReported(c.var.db));
}

export async function hideFeedback(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("feedbackId"));
	const row = id.success ? await c.var.db.Feedback.findByPk(id.data) : null;
	if (!row) return c.json(apiError("feedback_not_found"), 404);
	await removePhotos(c.env.PHOTOS, row.photos);
	await row.update({ hiddenAt: new Date(), photos: [] });
	return c.body(null, 204);
}

export async function dismissReports(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("feedbackId"));
	const row = id.success ? await c.var.db.Feedback.findByPk(id.data) : null;
	if (!row) return c.json(apiError("feedback_not_found"), 404);
	await row.update({ reportedBy: [] });
	return c.body(null, 204);
}
