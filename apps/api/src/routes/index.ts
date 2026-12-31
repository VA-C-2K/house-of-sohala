import { Hono } from "hono";
import type { AppEnv } from "../types";
import { adminRoutes } from "./admin";
import { availabilityRoutes } from "./availability";
import { businessRoutes } from "./business";
import { catalogRoutes } from "./catalog";
import { leadRoutes } from "./lead";
import { meRoutes } from "./me";
import { photoRoutes } from "./photo";

export const routes = new Hono<AppEnv>();

routes.get("/health", (c) => c.json({ ok: true }));
routes.route("/me", meRoutes);
routes.route("/business", businessRoutes);
routes.route("/leads", leadRoutes);
routes.route("/photos", photoRoutes);
routes.route("/admin", adminRoutes);
routes.route("/", catalogRoutes);
routes.route("/availability", availabilityRoutes);
