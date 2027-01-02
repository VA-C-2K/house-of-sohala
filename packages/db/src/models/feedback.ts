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
import type { Listing } from "./listing";
import type { User } from "./user";

export interface Feedback
	extends Model<InferAttributes<Feedback>, InferCreationAttributes<Feedback>> {
	id: CreationOptional<number>;
	userId: string;
	lenderId: number;
	listingId: number | null;
	rating: number;
	comment: string | null;
	photos: CreationOptional<string[]>;
	reportedBy: CreationOptional<string[]>;
	hiddenAt: Date | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	user?: NonAttribute<User>;
	lender?: NonAttribute<Lender>;
	listing?: NonAttribute<Listing>;
}

export function defineFeedback(sequelize: Sequelize) {
	return sequelize.define<Feedback>(
		"Feedback",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			userId: { type: DataTypes.UUID, allowNull: false },
			lenderId: { type: DataTypes.INTEGER, allowNull: false },
			listingId: { type: DataTypes.INTEGER },
			rating: { type: DataTypes.SMALLINT, allowNull: false },
			comment: { type: DataTypes.TEXT },
			photos: { type: DataTypes.ARRAY(DataTypes.TEXT) },
			reportedBy: { type: DataTypes.ARRAY(DataTypes.UUID) },
			hiddenAt: { type: DataTypes.DATE },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: { type: DataTypes.DATE },
		},
		{ tableName: "feedback", underscored: true, timestamps: false },
	);
}
