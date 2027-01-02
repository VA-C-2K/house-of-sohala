import { type Db, Op, type User } from "@sohala/db";
import {
	activeBookingStatuses,
	type MyLender,
	type TokenClaims,
} from "@sohala/shared";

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

const deletedUser = {
	id: "00000000-0000-0000-0000-000000000000",
	email: "deleted-user@invalid",
	name: "Deleted user",
};

async function removeSignIn(url: string, key: string, id: string) {
	const { status } = await fetch(`${url}/auth/v1/admin/users/${id}`, {
		method: "DELETE",
		headers: { apikey: key, authorization: `Bearer ${key}` },
	});
	if (status >= 300 && status !== 404) {
		throw new Error(`auth delete failed ${status}`);
	}
}

export function deleteAccount(
	db: Db,
	user: User,
	auth: { url: string; key: string },
) {
	const { id, email } = user;
	return db.sequelize.transaction(async (transaction) => {
		if (user.isAdmin) return "admin_account" as const;
		const member = await db.LenderMember.findOne({
			where: {
				status: "active",
				[Op.or]: [{ userId: id }, { userId: null, email }],
			},
			order: [["role", "ASC"]],
			transaction,
		});
		if (member?.role === "owner") return "owns_business" as const;
		if (member) return "staff_member" as const;
		const active = await db.Lead.count({
			where: { customerId: id, status: [...activeBookingStatuses] },
			transaction,
		});
		if (active) return "has_active_booking" as const;

		await db.User.findOrCreate({
			where: { id: deletedUser.id },
			defaults: deletedUser,
			transaction,
		});
		const feedback = await db.Feedback.findAll({
			where: { userId: id },
			attributes: ["photos"],
			transaction,
		});
		await db.Feedback.update(
			{
				reportedBy: db.sequelize.fn(
					"array_remove",
					db.sequelize.col("reported_by"),
					id,
				) as unknown as string[],
			},
			{ where: { reportedBy: { [Op.contains]: [id] } }, transaction },
		);
		await db.Lead.destroy({
			where: { customerId: id, bookedAt: null },
			transaction,
		});
		await db.Lead.update(
			{
				customerId: deletedUser.id,
				customerName: deletedUser.name,
				customerPhone: null,
				reviewComment: null,
			},
			{ where: { customerId: id }, transaction },
		);
		await db.Lead.update(
			{ addedBy: deletedUser.id },
			{ where: { addedBy: id }, transaction },
		);
		await db.BookingRequest.update(
			{ askedBy: deletedUser.id },
			{ where: { askedBy: id }, transaction },
		);
		await db.BookingRequest.update(
			{ adminId: null },
			{ where: { adminId: id }, transaction },
		);
		await db.Fee.update(
			{ markedBy: null },
			{ where: { markedBy: id }, transaction },
		);
		await db.Lender.update(
			{ approvedBy: null },
			{ where: { approvedBy: id }, transaction },
		);
		await db.LenderMember.destroy({
			where: { [Op.or]: [{ userId: id }, { email }] },
			transaction,
		});
		await user.destroy({ transaction });
		await removeSignIn(auth.url, auth.key, id);
		return feedback.flatMap((row) => row.photos);
	});
}
