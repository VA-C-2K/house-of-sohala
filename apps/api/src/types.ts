import type { Db, LenderMember, User } from "@sohala/db";

export type AppEnv = {
	Bindings: {
		HYPERDRIVE_CACHED: { connectionString: string };
		HYPERDRIVE_LIVE: { connectionString: string };
		SUPABASE_URL: string;
		PHOTOS: {
			put(
				key: string,
				value: ArrayBuffer,
				options: { httpMetadata: { contentType: string } },
			): Promise<unknown>;
			get(key: string): Promise<{
				body: ReadableStream;
				httpMetadata?: { contentType?: string };
			} | null>;
		};
	};
	Variables: {
		db: Db;
		jwtPayload: unknown;
		user: User;
		member: LenderMember;
	};
};
