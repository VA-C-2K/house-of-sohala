import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type NonAttribute,
	type Sequelize,
} from "sequelize";
import type { Lead } from "./lead";

export interface BookingSlot
	extends Model<
		InferAttributes<BookingSlot>,
		InferCreationAttributes<BookingSlot>
	> {
	id: CreationOptional<number>;
	leadId: number;
	teamId: number;
	startsAt: Date;
	endsAt: Date;
	place: string;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
	lead?: NonAttribute<Lead>;
}

export function defineBookingSlot(sequelize: Sequelize) {
	return sequelize.define<BookingSlot>(
		"BookingSlot",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			leadId: { type: DataTypes.INTEGER, allowNull: false },
			teamId: { type: DataTypes.SMALLINT, allowNull: false },
			startsAt: { type: DataTypes.DATE, allowNull: false },
			endsAt: { type: DataTypes.DATE, allowNull: false },
			place: { type: DataTypes.TEXT, allowNull: false },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "booking_slots", underscored: true },
	);
}
