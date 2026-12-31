import {
	bookingSchema,
	idSchema,
	type LeadResult,
	type LenderLead,
	leadActionSchema,
} from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { actOnLead, bookLead } from "../services/booking";
import { findLeads, toLenderLead } from "../services/lead";
import type { AppEnv } from "../types";

async function change<T extends z.ZodType>(
	c: Context<AppEnv>,
	schema: T,
	save: (
		id: number,
		data: z.output<T>,
	) => Promise<{ warnings: string[] } | string | null>,
) {
	const body = schema.safeParse(await c.req.json().catch(() => null));
	if (!body.success) {
		return c.json({ message: z.prettifyError(body.error) }, 400);
	}
	const id = idSchema.safeParse(c.req.param("leadId"));
	const result = id.success ? await save(id.data, body.data) : null;
	if (result === null) return c.json({ message: "Lead not found" }, 404);
	if (typeof result === "string") return c.json({ message: result }, 409);
	const [lead] = await findLeads(c.var.db, { id: id.data });
	return c.json<LeadResult>({
		...toLenderLead(lead as NonNullable<typeof lead>),
		warnings: result.warnings,
	});
}

export async function getLenderLeads(c: Context<AppEnv>) {
	const { lenderId } = c.var.member;
	const leads = await findLeads(c.var.db, { lenderId });
	return c.json<LenderLead[]>(leads.map(toLenderLead));
}

export function updateLead(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(c, leadActionSchema, (id, data) =>
		actOnLead(db, member.lenderId, id, data),
	);
}

export function markBooked(c: Context<AppEnv>) {
	const { db, member } = c.var;
	return change(c, bookingSchema, (id, data) =>
		bookLead(db, member.lenderId, id, data),
	);
}
