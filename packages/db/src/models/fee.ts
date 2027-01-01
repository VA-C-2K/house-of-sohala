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

export interface Fee
	extends Model<InferAttributes<Fee>, InferCreationAttributes<Fee>> {
	id: CreationOptional<number>;
	lenderId: number;
	month: string;
	amount: number;
	dueOn: string;
	paidAt: Date | null;
	markedBy: string | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
	lender?: NonAttribute<Lender>;
}

export function defineFee(sequelize: Sequelize) {
	return sequelize.define<Fee>(
		"Fee",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			lenderId: { type: DataTypes.INTEGER, allowNull: false },
			month: { type: DataTypes.DATEONLY, allowNull: false },
			amount: { type: DataTypes.INTEGER, allowNull: false },
			dueOn: { type: DataTypes.DATEONLY, allowNull: false },
			paidAt: { type: DataTypes.DATE },
			markedBy: { type: DataTypes.UUID },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "fees", underscored: true },
	);
}
