import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { limitBody } from "./middleware/limits";
import { routes } from "./routes";
import type { AppEnv } from "./types";

const app = new Hono<AppEnv>();

app.use(limitBody);
app.route("/", routes);

app.onError((error, c) => {
	if (error instanceof HTTPException) {
		return c.json({ message: "Sign in again" }, error.status);
	}
	console.error(error);
	return c.json({ message: "Something went wrong" }, 500);
});

export default app;
