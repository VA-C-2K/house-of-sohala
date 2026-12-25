import type { Db } from "@sohala/db";

export type AppEnv = {
	Bindings: {
		HYPERDRIVE: { connectionString: string };
	};
	Variables: {
		db: Db;
	};
};
