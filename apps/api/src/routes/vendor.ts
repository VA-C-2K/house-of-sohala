import type { FastifyInstance } from "fastify";
import { getVendors } from "../controllers/vendor";

export async function vendorRoutes(app: FastifyInstance) {
	app.get("/vendors", getVendors);
}
