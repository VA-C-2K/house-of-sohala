import { type MemberRole, memberRoles } from "@sohala/shared";
import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type NonAttribute,
	type Sequelize,
} from "sequelize";
import type { Lender } from "./lender";
import type { User } from "./user";

export interface LenderMember
	extends Model<
		InferAttributes<LenderMember>,
		InferCreationAttributes<LenderMember>
	> {
	id: CreationOptional<number>;
	lenderId: number;
	email: string;
	userId: string | null;
	role: MemberRole;
	status: CreationOptional<"active" | "removed">;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
	lender?: NonAttribute<Lender>;
	user?: NonAttribute<User>;
}

export function defineLenderMember(sequelize: Sequelize) {
	return sequelize.define<LenderMember>(
		"LenderMember",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			lenderId: { type: DataTypes.INTEGER, allowNull: false },
			email: { type: DataTypes.TEXT, allowNull: false },
			userId: { type: DataTypes.UUID },
			role: { type: DataTypes.ENUM(...memberRoles), allowNull: false },
			status: { type: DataTypes.ENUM("active", "removed") },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "lender_members", underscored: true },
	);
}
