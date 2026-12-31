import { Hono } from "hono";
import {
	answerLead,
	cancelLead,
	changeDate,
	confirmCancelled,
	createContact,
	createEnquiry,
	getMyLeads,
	requestCancel,
} from "../controllers/lead";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitWrites } from "../middleware/limits";
import type { AppEnv } from "../types";

export const leadRoutes = new Hono<AppEnv>();

leadRoutes.use(verifyToken, limitWrites, withLiveDb, withUser);
leadRoutes.get("/", getMyLeads);
leadRoutes.post("/contact", createContact);
leadRoutes.post("/enquiry", createEnquiry);
leadRoutes.post("/:leadId/cancel", cancelLead);
leadRoutes.post("/:leadId/date-change", changeDate);
leadRoutes.post("/:leadId/cancellation", requestCancel);
leadRoutes.post("/:leadId/cancellation/confirm", confirmCancelled);
leadRoutes.post("/:leadId/answer", answerLead);
