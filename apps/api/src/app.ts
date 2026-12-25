import { Hono } from "hono";
import { vendorRoutes } from "./routes/vendor";
import type { AppEnv } from "./types";

const app = new Hono<AppEnv>();

app.get("/health", (c) => c.json({ ok: true }));
app.route("/vendors", vendorRoutes);

app.onError((error, c) => {
	console.error(error);
	return c.json({ message: "Something went wrong" }, 500);
});

export default app;
