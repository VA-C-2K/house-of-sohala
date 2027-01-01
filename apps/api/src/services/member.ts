import type { Db } from "@sohala/db";
import { accountLimits } from "@sohala/shared";
import { planOn } from "./plan";

export function listMembers({ LenderMember, User }: Db, lenderId: number) {
	return LenderMember.findAll({
		where: { lenderId, status: "active" },
		include: { model: User, as: "user", attributes: ["name"] },
		order: [["id", "ASC"]],
	});
}

export function addStaff(db: Db, lenderId: number, email: string) {
	const { sequelize, Lender, LenderMember } = db;
	return sequelize.transaction(async (transaction) => {
		const lender = await Lender.findByPk(lenderId, {
			lock: transaction.LOCK.NO_KEY_UPDATE,
			transaction,
			rejectOnEmpty: true,
		});
		if (planOn(lender) !== "full") return "plan_no_staff";
		const old = await LenderMember.findOne({
			where: { lenderId, email },
			transaction,
		});
		if (old?.status === "active") return "already_member";
		const active = await LenderMember.count({
			where: { lenderId, status: "active" },
			transaction,
		});
		if (active >= accountLimits.members) return "member_limit";
		const values = { role: "staff", status: "active", userId: null } as const;
		return old
			? old.update(values, { transaction })
			: LenderMember.create({ ...values, lenderId, email }, { transaction });
	});
}
