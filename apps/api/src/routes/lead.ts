import { Hono } from "hono";
import {
	cancelLead,
	createContact,
	createEnquiry,
	getMyLeads,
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
