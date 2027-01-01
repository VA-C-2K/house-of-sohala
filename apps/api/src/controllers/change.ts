import { apiError, type ErrorCode, idSchema } from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types";

export async function change<T extends z.ZodType, R extends object>(
	c: Context<AppEnv>,
	param: string,
	schema: T,
	input: unknown,
	save: (id: number, data: z.output<T>) => Promise<R | ErrorCode | null>,
	reply: (result: R, id: number) => Promise<Response>,
) {
	const body = schema.safeParse(input);
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const id = idSchema.safeParse(c.req.param(param));
	const result = id.success ? await save(id.data, body.data) : null;
	if (result === null) return c.json(apiError("not_found"), 404);
	if (typeof result === "string") return c.json(apiError(result), 409);
	return reply(result, id.data as number);
}

export const readJson = (c: Context<AppEnv>): Promise<unknown> =>
	c.req.json().catch(() => null);
