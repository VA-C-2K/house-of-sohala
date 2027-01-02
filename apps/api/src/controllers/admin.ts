import {
	apiError,
	type Business,
	type BusinessListing,
	idSchema,
	lenderReviewSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { toBusiness } from "../services/lender";
import { listListings, toBusinessListing } from "../services/listing";
import { notifyLender } from "../services/notify";
import type { AppEnv } from "../types";

export async function getApplicants(c: Context<AppEnv>) {
	const lenders = await c.var.db.Lender.findAll({
		where: { status: "pending" },
		order: [["createdAt", "ASC"]],
	});
	return c.json<Business[]>(lenders.map(toBusiness));
}

export async function getApplicantListings(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("lenderId"));
	if (!id.success) return c.json(apiError("nothing_to_check"), 404);
	const listings = await listListings(c.var.db, id.data);
	return c.json<BusinessListing[]>(listings.map(toBusinessListing));
}

export async function reviewApplicant(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("lenderId"));
	const body = lenderReviewSchema.safeParse(
		await c.req.json().catch(() => null),
	);
	if (!body.success) {
		return c.json(apiError("approve_or_reject"), 400);
	}
	const lender = id.success
		? await c.var.db.Lender.findOne({
				where: { id: id.data, status: ["pending", "approved"] },
			})
		: null;
	if (!lender) return c.json(apiError("nothing_to_check"), 404);

	const { status, reason } = body.data;
	await lender.update(
		status === "approved"
			? {
					status,
					approvedAt: lender.approvedAt ?? new Date(),
					approvedBy: c.var.user.id,
					rejectReason: null,
				}
			: { status, rejectReason: reason },
	);
	const isApproved = status === "approved";
	await notifyLender(c.var.db, lender.id, {
		type: isApproved ? "lender_approved" : "lender_rejected",
		body: isApproved
			? `${lender.name} is approved`
			: `${lender.name} was not approved: ${reason}`,
		link: null,
		values: { name: lender.name, reason: isApproved ? undefined : reason },
	});
	return c.json<Business>(toBusiness(lender));
}
