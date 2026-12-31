import { Hono } from "hono";
import { getMe, updateMe } from "../controllers/me";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import type { AppEnv } from "../types";

export const meRoutes = new Hono<AppEnv>();

meRoutes.use(verifyToken, withLiveDb, withUser);
meRoutes.get("/", getMe);
meRoutes.patch("/", updateMe);
