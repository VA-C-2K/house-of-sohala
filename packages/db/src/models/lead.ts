import {
	type LeadChannel,
	type LeadStatus,
	leadChannels,
	leadStatuses,
	type Payment,
} from "@sohala/shared";
import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type NonAttribute,
	type Sequelize,
} from "sequelize";
import type { BookingRequest } from "./booking-request";
import type { BookingSlot } from "./booking-slot";
import type { LeadItem } from "./lead-item";
import type { Lender } from "./lender";

export interface Lead
	extends Model<InferAttributes<Lead>, InferCreationAttributes<Lead>> {
	id: CreationOptional<number>;
	ref: CreationOptional<string>;
	customerId: string | null;
	customerName: string | null;
	customerPhone: string | null;
	addedBy: string | null;
	lenderId: number;
	channel: LeadChannel;
	eventDate: string;
	eventTime: string | null;
	days: CreationOptional<number>;
	outOn: string | null;
	backOn: string | null;
	status: LeadStatus;
	bookedAt: Date | null;
	amount: number | null;
	cleaningMarked: boolean | null;
	payments: CreationOptional<Payment[]>;
	replyBy: Date | null;
	listedTotal: number | null;
	lenderSays: boolean | null;
	customerSays: boolean | null;
	adminSays: boolean | null;
	rating: number | null;
	reviewComment: string | null;
	reviewedAt: Date | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
	items?: NonAttribute<LeadItem[]>;
	slots?: NonAttribute<BookingSlot[]>;
	requests?: NonAttribute<BookingRequest[]>;
	lender?: NonAttribute<Lender>;
	names?: NonAttribute<Map<string, string>>;
}

export function defineLead(sequelize: Sequelize) {
	return sequelize.define<Lead>(
		"Lead",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			ref: { type: DataTypes.TEXT },
			customerId: { type: DataTypes.UUID },
			customerName: { type: DataTypes.TEXT },
			customerPhone: { type: DataTypes.TEXT },
			addedBy: { type: DataTypes.UUID },
			lenderId: { type: DataTypes.INTEGER, allowNull: false },
			channel: { type: DataTypes.ENUM(...leadChannels), allowNull: false },
			eventDate: { type: DataTypes.DATEONLY, allowNull: false },
			eventTime: { type: DataTypes.TIME },
			days: { type: DataTypes.SMALLINT },
			outOn: { type: DataTypes.DATEONLY },
			backOn: { type: DataTypes.DATEONLY },
			status: { type: DataTypes.ENUM(...leadStatuses), allowNull: false },
			bookedAt: { type: DataTypes.DATE },
			amount: { type: DataTypes.INTEGER },
			cleaningMarked: { type: DataTypes.BOOLEAN },
			payments: { type: DataTypes.JSONB },
			replyBy: { type: DataTypes.DATE },
			listedTotal: { type: DataTypes.INTEGER },
			lenderSays: { type: DataTypes.BOOLEAN },
			customerSays: { type: DataTypes.BOOLEAN },
			adminSays: { type: DataTypes.BOOLEAN },
			rating: { type: DataTypes.SMALLINT },
			reviewComment: { type: DataTypes.TEXT },
			reviewedAt: { type: DataTypes.DATE },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "leads", underscored: true },
	);
}
