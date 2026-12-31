import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface NotifyRequest
	extends Model<
		InferAttributes<NotifyRequest>,
		InferCreationAttributes<NotifyRequest>
	> {
	id: CreationOptional<number>;
	userId: string;
	listingId: number;
	listingSizeId: number | null;
	eventDate: string;
	days: CreationOptional<number>;
	alertedAt: Date | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
}

export function defineNotifyRequest(sequelize: Sequelize) {
	return sequelize.define<NotifyRequest>(
		"NotifyRequest",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			userId: { type: DataTypes.UUID, allowNull: false },
			listingId: { type: DataTypes.INTEGER, allowNull: false },
			listingSizeId: { type: DataTypes.INTEGER },
			eventDate: { type: DataTypes.DATEONLY, allowNull: false },
			days: { type: DataTypes.SMALLINT },
			alertedAt: { type: DataTypes.DATE },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
		},
		{ tableName: "notify_requests", underscored: true, updatedAt: false },
	);
}
