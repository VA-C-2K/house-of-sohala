import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface BookingRequest
	extends Model<
		InferAttributes<BookingRequest>,
		InferCreationAttributes<BookingRequest>
	> {
	id: CreationOptional<number>;
	leadId: number;
	type: "date_change" | "cancel";
	askedBy: string;
	reason: string | null;
	note: string | null;
	proofKey: string | null;
	newDate: string | null;
	newTime: string | null;
	replyBy: Date | null;
	customerConfirms: boolean | null;
	status: CreationOptional<"pending" | "approved" | "declined" | "expired">;
	adminId: string | null;
	adminNote: string | null;
	decidedAt: Date | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
}

export function defineBookingRequest(sequelize: Sequelize) {
	return sequelize.define<BookingRequest>(
		"BookingRequest",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			leadId: { type: DataTypes.INTEGER, allowNull: false },
			type: { type: DataTypes.ENUM("date_change", "cancel"), allowNull: false },
			askedBy: { type: DataTypes.UUID, allowNull: false },
			reason: { type: DataTypes.TEXT },
			note: { type: DataTypes.TEXT },
			proofKey: { type: DataTypes.TEXT },
			newDate: { type: DataTypes.DATEONLY },
			newTime: { type: DataTypes.TIME },
			replyBy: { type: DataTypes.DATE },
			customerConfirms: { type: DataTypes.BOOLEAN },
			status: {
				type: DataTypes.ENUM("pending", "approved", "declined", "expired"),
			},
			adminId: { type: DataTypes.UUID },
			adminNote: { type: DataTypes.TEXT },
			decidedAt: { type: DataTypes.DATE },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "booking_requests", underscored: true },
	);
}
