import type { Db, LenderMember, User } from "@sohala/db";

export type AppEnv = {
	Bindings: {
		HYPERDRIVE_CACHED: { connectionString: string };
		HYPERDRIVE_LIVE: { connectionString: string };
		SUPABASE_URL: string;
		WRITE_LIMIT: {
			limit(options: { key: string }): Promise<{ success: boolean }>;
		};
		ASK_LIMIT: {
			limit(options: { key: string }): Promise<{ success: boolean }>;
		};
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
				limit: number;
			}): Promise<{ objects: unknown[] }>;
		};
	};
	Variables: {
		db: Db;
		jwtPayload: unknown;
		user: User;
		member: LenderMember;
	};
};
