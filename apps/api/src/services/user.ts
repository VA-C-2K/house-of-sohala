import { type Db, Op, type User } from "@sohala/db";
import type { MyLender, TokenClaims } from "@sohala/shared";

export async function signIn(
	{ User }: Db,
	{ sub, email, user_metadata }: TokenClaims,
) {
	const user =
		(await User.findByPk(sub)) ??
		(
			await User.findOrCreate({
				where: { id: sub },
				defaults: { id: sub, email, name: user_metadata?.full_name ?? email },
			})
		)[0];
	return user.email === email ? user : user.update({ email });
}

export function findMembership(
	{ LenderMember }: Db,
	{ id, email }: User,
	lenderId: number,
) {
	return LenderMember.findOne({
		where: {
			lenderId,
			status: "active",
			[Op.or]: [{ userId: id }, { userId: null, email }],
		},
	});
}

export async function listMyLenders(
	{ Lender, LenderMember }: Db,
	{ id, email }: User,
) {
	await LenderMember.update(
		{ userId: id },
		{ where: { email, userId: null, status: "active" } },
	);
	const members = await LenderMember.findAll({
		where: { userId: id, status: "active" },
		include: {
			model: Lender,
			as: "lender",
			attributes: ["id", "name", "kind", "status"],
		},
		order: [["lenderId", "ASC"]],
	});
	return members.flatMap<MyLender>(({ role, lender }) =>
		lender
			? {
					id: lender.id,
					name: lender.name,
					kind: lender.kind,
					status: lender.status,
					role,
				}
			: [],
	);
}
