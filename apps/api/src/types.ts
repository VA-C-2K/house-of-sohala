import type { Db } from "@sohala/db";

export type AppEnv = {
	Bindings: {
		HYPERDRIVE_CACHED: { connectionString: string };
		HYPERDRIVE_LIVE: { connectionString: string };
	};
	Variables: {
		db: Db;
	};
};
