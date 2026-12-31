import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { adminRoutes } from "./routes/admin";
import { availabilityRoutes } from "./routes/availability";
import { businessRoutes } from "./routes/business";
import { catalogRoutes } from "./routes/catalog";
import { meRoutes } from "./routes/me";
import { photoRoutes } from "./routes/photo";
import type { AppEnv } from "./types";

const app = new Hono<AppEnv>();

app.get("/health", (c) => c.json({ ok: true }));
app.route("/me", meRoutes);
app.route("/business", businessRoutes);
app.route("/photos", photoRoutes);
app.route("/admin", adminRoutes);
app.route("/", catalogRoutes);
app.route("/availability", availabilityRoutes);

app.onError((error, c) => {
	if (error instanceof HTTPException) {
		return c.json({ message: "Sign in again" }, error.status);
	}
	console.error(error);
	return c.json({ message: "Something went wrong" }, 500);
});

export default app;
