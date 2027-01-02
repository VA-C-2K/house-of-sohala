import { createDb } from "@sohala/db";
import { alertFreed, expireEnquiries } from "./services/alerts";
import { indiaDay } from "./services/availability";
import { billMonth } from "./services/plan";
import type { AppEnv } from "./types";

const billingCron = "30 19 * * *";

export async function runJobs(env: AppEnv["Bindings"], cron: string) {
	const db = createDb(env.HYPERDRIVE_LIVE.connectionString);
	try {
		if (cron === billingCron) {
			await billMonth(db, indiaDay());
		} else {
			await expireEnquiries(db);
			await alertFreed(db);
		}
	} finally {
		await Promise.all(db.pending);
		await db.sequelize.close();
	}
}
