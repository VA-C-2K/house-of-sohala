import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface BlockedDay
	extends Model<
		InferAttributes<BlockedDay>,
		InferCreationAttributes<BlockedDay>
	> {
	id: CreationOptional<number>;
	lenderId: number;
	listingSizeId: number | null;
	day: string;
	pieces: CreationOptional<number>;
	reason: "cleaning" | "busy";
	leadId: number | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
}

export function defineBlockedDay(sequelize: Sequelize) {
	return sequelize.define<BlockedDay>(
		"BlockedDay",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			lenderId: { type: DataTypes.INTEGER, allowNull: false },
			listingSizeId: { type: DataTypes.INTEGER },
			day: { type: DataTypes.DATEONLY, allowNull: false },
			pieces: { type: DataTypes.SMALLINT },
			reason: { type: DataTypes.ENUM("cleaning", "busy"), allowNull: false },
			leadId: { type: DataTypes.INTEGER },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "blocked_days", underscored: true },
	);
}
