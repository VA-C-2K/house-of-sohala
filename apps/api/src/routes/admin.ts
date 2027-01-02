import { Hono } from "hono";
import {
	getApplicantListings,
	getApplicants,
	reviewApplicant,
} from "../controllers/admin";
import {
	decideCancellation,
	getCancellations,
	getDisputes,
	getProof,
	settleDispute,
} from "../controllers/dispute";
import {
	dismissReports,
	getReported,
	hideFeedback,
} from "../controllers/feedback";
import { getFees, markFee } from "../controllers/plan";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitUser } from "../middleware/limits";
import { requireAdmin } from "../middleware/roles";
import type { AppEnv } from "../types";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use(verifyToken, limitUser, withLiveDb, withUser, requireAdmin);
adminRoutes.get("/lenders", getApplicants);
adminRoutes.patch("/lenders/:lenderId", reviewApplicant);
adminRoutes.get("/lenders/:lenderId/listings", getApplicantListings);
adminRoutes.get("/cancellations", getCancellations);
adminRoutes.get("/cancellations/:requestId/proof", getProof);
adminRoutes.patch("/cancellations/:requestId", decideCancellation);
adminRoutes.get("/disputes", getDisputes);
adminRoutes.patch("/disputes/:leadId", settleDispute);
adminRoutes.get("/fees", getFees);
adminRoutes.patch("/fees/:feeId", markFee);
adminRoutes.get("/feedback", getReported);
adminRoutes.delete("/feedback/:feedbackId", hideFeedback);
adminRoutes.delete("/feedback/:feedbackId/reports", dismissReports);
