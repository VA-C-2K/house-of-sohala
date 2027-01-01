import { Hono } from "hono";
import type { AppEnv } from "../types";
import { adminRoutes } from "./admin";
import { availabilityRoutes } from "./availability";
import { businessRoutes } from "./business";
import { catalogRoutes } from "./catalog";
import { feedbackRoutes } from "./feedback";
import { leadRoutes } from "./lead";
import { likeRoutes } from "./like";
import { meRoutes } from "./me";
import { photoRoutes } from "./photo";
import { publicRoutes } from "./public";

export const routes = new Hono<AppEnv>();

routes.get("/health", (c) => c.json({ ok: true }));
routes.route("/me", meRoutes);
routes.route("/business", businessRoutes);
routes.route("/leads", leadRoutes);
routes.route("/likes", likeRoutes);
routes.route("/feedback", feedbackRoutes);
routes.route("/photos", photoRoutes);
routes.route("/admin", adminRoutes);
routes.route("/", catalogRoutes);
routes.route("/", publicRoutes);
routes.route("/availability", availabilityRoutes);
