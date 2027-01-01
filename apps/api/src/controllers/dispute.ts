import { type Lead, Op } from "@sohala/db";
import {
	apiError,
	type CancelCase,
	cancelDecisionSchema,
	type DisputeCase,
	disputeSchema,
	idSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { findLeads, sideOf, toLenderLead, toReview } from "../services/lead";
import { notifyLead } from "../services/notify";
import { decideCancel } from "../services/request";
import { disputed } from "../services/review";
import type { AppEnv } from "../types";
import { change, readJson } from "./change";

const lenderOf = (lead: Lead) => {
	const { id, name, phone } = lead.lender as NonNullable<Lead["lender"]>;
	return { id, name, phone };
};

export async function getCancellations(c: Context<AppEnv>) {
	const { db } = c.var;
	const requests = await db.BookingRequest.findAll({
		where: { type: "cancel", status: "pending" },
		order: [["id", "ASC"]],
		limit: 100,
	});
	const leads = await findLeads(db, {
		id: requests.map(({ leadId }) => leadId),
	});
	return c.json<CancelCase[]>(
		requests.flatMap((request) => {
			const lead = leads.find(({ id }) => id === request.leadId);
			if (!lead) return [];
			return {
				requestId: request.id,
				by: sideOf(lead, request.askedBy),
				reason: request.reason,
				note: request.note,
				hasProof: request.proofKey !== null,
				lender: lenderOf(lead),
				lead: toLenderLead(lead),
			};
		}),
	);
}

export async function getProof(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("requestId"));
	const request = id.success
		? await c.var.db.BookingRequest.findByPk(id.data)
		: null;
	const proof = request?.proofKey
		? await c.env.PHOTOS.get(request.proofKey)
		: null;
	if (!proof) return c.json(apiError("no_proof"), 404);
	return c.body(proof.body, 200, {
		"Content-Type": proof.httpMetadata?.contentType ?? "image/webp",
		"Cache-Control": "no-store",
		"X-Content-Type-Options": "nosniff",
	});
}

export async function decideCancellation(c: Context<AppEnv>) {
	const { db, user } = c.var;
	let isApproved = false;
	return change(
		c,
		"requestId",
		cancelDecisionSchema,
		await readJson(c),
		(id, data) => {
			isApproved = data.approve;
			return decideCancel(db, user.id, id, data);
		},
		async ({ leadId }) => {
			const [type, text] = isApproved
				? ["cancel_approved", "The booking is cancelled"]
				: ["cancel_declined", "Cancel was refused, the booking stands"];
			await notifyLead(db, leadId, "lender", type, text);
			await notifyLead(db, leadId, "customer", type, text);
			return c.body(null, 204);
		},
	);
}

export async function getDisputes(c: Context<AppEnv>) {
	const { db } = c.var;
	const found = await db.Lead.findAll({
		attributes: ["id"],
		where: disputed,
		order: [["id", "ASC"]],
		limit: 100,
	});
	const leads = await findLeads(db, { id: found.map(({ id }) => id) });
	return c.json<DisputeCase[]>(
		leads.map((lead) => ({
			customerSays: lead.customerSays,
			lenderSays: lead.lenderSays,
			review: toReview(lead),
			lender: lenderOf(lead),
			lead: toLenderLead(lead),
		})),
	);
}

export async function settleDispute(c: Context<AppEnv>) {
	const { db } = c.var;
	return change(
		c,
		"leadId",
		disputeSchema,
		await readJson(c),
		async (id, { booked }) => {
			const [settled] = await db.Lead.update(
				{ adminSays: booked },
				{ where: { [Op.and]: [{ id }, disputed] } },
			);
			return settled ? {} : null;
		},
		async () => c.body(null, 204),
	);
}
