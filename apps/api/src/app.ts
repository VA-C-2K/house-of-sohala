import Fastify from "fastify";
import { vendorRoutes } from "./routes/vendor";

export function buildApp() {
	const app = Fastify({ logger: true });
	app.get("/health", async () => ({ ok: true }));
	app.register(vendorRoutes);
	return app;
}
