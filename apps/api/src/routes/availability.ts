import { Hono } from "hono";
import {
	getArtistAvailability,
	getAvailability,
} from "../controllers/availability";
import { withLiveDb } from "../middleware/db";
import type { AppEnv } from "../types";

export const availabilityRoutes = new Hono<AppEnv>();

availabilityRoutes.get("/", withLiveDb, getAvailability);
availabilityRoutes.get("/:lenderId", withLiveDb, getArtistAvailability);
