import { Hono } from "hono";
import { getApplicants, reviewApplicant } from "../controllers/admin";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { requireAdmin } from "../middleware/roles";
import type { AppEnv } from "../types";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use(verifyToken, withLiveDb, withUser, requireAdmin);
adminRoutes.get("/lenders", getApplicants);
adminRoutes.patch("/lenders/:lenderId", reviewApplicant);
