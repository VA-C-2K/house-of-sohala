import { Hono } from "hono";
import { getPushKey } from "../controllers/push";
import { askReet } from "../controllers/reet";
import { countView } from "../controllers/result";
import { withCachedDb, withLiveDb } from "../middleware/db";
import { limitVisitor } from "../middleware/limits";
import type { AppEnv } from "../types";

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.post("/ask", limitVisitor("ASK_LIMIT"), withCachedDb, askReet);
publicRoutes.post("/views", limitVisitor("WRITE_LIMIT"), withLiveDb, countView);
publicRoutes.get("/push/key", getPushKey);
