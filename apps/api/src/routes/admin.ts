import { Hono } from "hono";
import { getApplicants, reviewApplicant } from "../controllers/admin";
import {
	decideCancellation,
	getCancellations,
	getDisputes,
	getProof,
	settleDispute,
} from "../controllers/dispute";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitWrites } from "../middleware/limits";
import { requireAdmin } from "../middleware/roles";
import type { AppEnv } from "../types";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use(verifyToken, limitWrites, withLiveDb, withUser, requireAdmin);
adminRoutes.get("/lenders", getApplicants);
adminRoutes.patch("/lenders/:lenderId", reviewApplicant);
adminRoutes.get("/cancellations", getCancellations);
adminRoutes.get("/cancellations/:requestId/proof", getProof);
adminRoutes.patch("/cancellations/:requestId", decideCancellation);
adminRoutes.get("/disputes", getDisputes);
adminRoutes.patch("/disputes/:leadId", settleDispute);
