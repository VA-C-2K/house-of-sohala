import { Hono } from "hono";
import { deleteMe, getMe, updateMe } from "../controllers/me";
import {
	createAlert,
	getAlerts,
	getNotifications,
	readNotifications,
	removeAlert,
} from "../controllers/notification";
import { addDevice, removeDevice } from "../controllers/push";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitUser } from "../middleware/limits";
import type { AppEnv } from "../types";

export const meRoutes = new Hono<AppEnv>();

meRoutes.use(verifyToken, limitUser, withLiveDb, withUser);
meRoutes.get("/", getMe);
meRoutes.patch("/", updateMe);
meRoutes.delete("/", deleteMe);
meRoutes.get("/notifications", getNotifications);
meRoutes.post("/notifications/read", readNotifications);
meRoutes.get("/alerts", getAlerts);
meRoutes.post("/alerts", createAlert);
meRoutes.delete("/alerts/:alertId", removeAlert);
meRoutes.post("/push", addDevice);
meRoutes.delete("/push", removeDevice);
