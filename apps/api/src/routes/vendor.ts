import { Hono } from "hono";
import { getVendors } from "../controllers/vendor";
import { withDb } from "../middleware/db";
import type { AppEnv } from "../types";

export const vendorRoutes = new Hono<AppEnv>();

vendorRoutes.use(withDb);
vendorRoutes.get("/", getVendors);
