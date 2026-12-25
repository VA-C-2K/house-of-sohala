import { vendorListQuerySchema } from "@sohala/shared";
import type { Context } from "hono";
import { listApprovedVendors } from "../services/vendor";
import type { AppEnv } from "../types";

export async function getVendors(c: Context<AppEnv>) {
	const query = vendorListQuerySchema.safeParse(c.req.query());
	if (!query.success) {
		return c.json({ message: "Invalid category" }, 400);
	}
	return c.json(await listApprovedVendors(c.var.db, query.data));
}
