import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface DailyCount
	extends Model<
		InferAttributes<DailyCount>,
		InferCreationAttributes<DailyCount>
	> {
	id: CreationOptional<number>;
	day: string;
	metric: "view" | "save" | "search";
	lenderId: number | null;
	listingId: number | null;
	term: CreationOptional<string>;
	total: CreationOptional<number>;
	isDemo: CreationOptional<boolean>;
}

export function defineDailyCount(sequelize: Sequelize) {
	return sequelize.define<DailyCount>(
		"DailyCount",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			day: { type: DataTypes.DATEONLY, allowNull: false },
			metric: {
				type: DataTypes.ENUM("view", "save", "search"),
				allowNull: false,
			},
			lenderId: { type: DataTypes.INTEGER },
			listingId: { type: DataTypes.INTEGER },
			term: { type: DataTypes.TEXT },
			total: { type: DataTypes.INTEGER },
			isDemo: { type: DataTypes.BOOLEAN },
		},
		{ tableName: "daily_counts", underscored: true, timestamps: false },
	);
}
