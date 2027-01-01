import type { Db, InferCreationAttributes, Lender, User } from "@sohala/db";
import { accountLimits, type Business } from "@sohala/shared";

export function createLender(
	{ sequelize, Lender, LenderMember, User }: Db,
	{ id: userId, email }: User,
	values: Partial<InferCreationAttributes<Lender>> &
		Pick<Lender, "kind" | "name" | "area" | "address" | "phone" | "whatsapp">,
) {
	return sequelize.transaction(async (transaction) => {
		await User.findByPk(userId, { lock: true, transaction });
		const owned = await LenderMember.count({
			where: { userId, role: "owner" },
			transaction,
		});
		if (owned >= accountLimits.businesses) return null;
		const lender = await Lender.create(
			values as InferCreationAttributes<Lender>,
			{
				transaction,
			},
		);
		await LenderMember.create(
			{ lenderId: lender.id, email, userId, role: "owner" },
			{ transaction },
		);
		return lender;
	});
}

export function toBusiness(lender: Lender): Business {
	return {
		id: lender.id,
		kind: lender.kind,
		name: lender.name,
		area: lender.area,
		address: lender.address,
		phone: lender.phone,
		whatsapp: lender.whatsapp,
		lat: lender.lat ?? null,
		lng: lender.lng ?? null,
		coverPhotoKey: lender.coverPhotoKey ?? null,
		styles: lender.styles,
		teams: lender.teams,
		profile: lender.profile as Business["profile"],
		status: lender.status,
		approvedAt: lender.approvedAt?.toISOString() ?? null,
		rejectReason: lender.rejectReason,
		createdAt: lender.createdAt.toISOString(),
	};
}
