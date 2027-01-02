import { apiError } from "@sohala/shared";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { runJobs } from "./jobs";
import { limitBody, limitIp } from "./middleware/limits";
import { routes } from "./routes";
import type { AppEnv } from "./types";

export const app = new Hono<AppEnv>();

app.use(limitIp);
app.use(limitBody);
app.route("/", routes);

app.onError((error, c) => {
	if (error instanceof HTTPException) {
		return c.json(apiError("sign_in_again"), error.status);
	}
	console.error(error);
	return c.json(apiError("server_error"), 500);
});

export default {
	fetch: app.fetch,
	scheduled: ({ cron }: { cron: string }, env: AppEnv["Bindings"]) =>
		runJobs(env, cron),
};
