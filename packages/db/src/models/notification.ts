import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface Notification
	extends Model<
		InferAttributes<Notification>,
		InferCreationAttributes<Notification>
	> {
	id: CreationOptional<number>;
	userId: string;
	type: string;
	body: string;
	link: string | null;
	readAt: Date | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
}

export function defineNotification(sequelize: Sequelize) {
	return sequelize.define<Notification>(
		"Notification",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			userId: { type: DataTypes.UUID, allowNull: false },
			type: { type: DataTypes.TEXT, allowNull: false },
			body: { type: DataTypes.TEXT, allowNull: false },
			link: { type: DataTypes.TEXT },
			readAt: { type: DataTypes.DATE },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
		},
		{ tableName: "notifications", underscored: true, updatedAt: false },
	);
}
