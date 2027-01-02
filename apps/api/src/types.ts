import type { Db, LenderMember, User } from "@sohala/db";

type RateLimit = {
	limit(options: { key: string }): Promise<{ success: boolean }>;
};

export type AppEnv = {
	Bindings: {
		HYPERDRIVE_CACHED: { connectionString: string };
		HYPERDRIVE_LIVE: { connectionString: string };
		SUPABASE_URL: string;
		SUPABASE_SERVICE_ROLE_KEY?: string;
		WRITE_LIMIT: RateLimit;
		READ_LIMIT: RateLimit;
		IP_READ_LIMIT: RateLimit;
		IP_WRITE_LIMIT: RateLimit;
		ASK_LIMIT: RateLimit;
		AI: {
			run(model: string, input: object): Promise<{ response?: unknown }>;
		};
		GEMINI_API_KEY?: string;
		VAPID_PUBLIC_KEY?: string;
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
			delete(key: string): Promise<void>;
			list(options: {
				prefix: string;
				limit?: number;
				cursor?: string;
			}): Promise<{
				objects: { uploaded: Date }[];
				truncated: boolean;
				cursor?: string;
			}>;
		};
	};
	Variables: {
		db: Db;
		jwtPayload: unknown;
		user: User;
		member: LenderMember;
	};
};
