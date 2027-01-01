import type { LenderMember } from "@sohala/db";
import { apiError, idSchema, type Member, memberSchema } from "@sohala/shared";
import type { Context } from "hono";
import { z } from "zod";
import { addStaff, listMembers } from "../services/member";
import type { AppEnv } from "../types";
import { readJson } from "./change";

const toMember = ({ id, email, role, user }: LenderMember): Member => ({
	id,
	email,
	role,
	name: user?.name ?? null,
});

export async function getMembers(c: Context<AppEnv>) {
	const members = await listMembers(c.var.db, c.var.member.lenderId);
	return c.json<Member[]>(members.map(toMember));
}

export async function createMember(c: Context<AppEnv>) {
	const body = memberSchema.safeParse(await readJson(c));
	if (!body.success) {
		return c.json(apiError("invalid", z.prettifyError(body.error)), 400);
	}
	const { db, member } = c.var;
	const added = await addStaff(db, member.lenderId, body.data.email);
	if (typeof added === "string") return c.json(apiError(added), 409);
	return c.json<Member>(toMember(added), 201);
}

export async function removeMember(c: Context<AppEnv>) {
	const id = idSchema.safeParse(c.req.param("memberId"));
	const { db, member } = c.var;
	const found = id.success
		? await db.LenderMember.findOne({
				where: { id: id.data, lenderId: member.lenderId, status: "active" },
			})
		: null;
	if (!found) return c.json(apiError("not_found"), 404);
	if (found.role === "owner") return c.json(apiError("owner_stays"), 409);
	await found.update({ status: "removed" });
	return c.body(null, 204);
}
