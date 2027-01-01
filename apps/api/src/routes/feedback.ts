import { Hono } from "hono";
import { addReport, createFeedback } from "../controllers/feedback";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitWrites } from "../middleware/limits";
import type { AppEnv } from "../types";

export const feedbackRoutes = new Hono<AppEnv>();

feedbackRoutes.use(verifyToken, limitWrites, withLiveDb, withUser);
feedbackRoutes.post("/", createFeedback);
feedbackRoutes.post("/:feedbackId/report", addReport);
