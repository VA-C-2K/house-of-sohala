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
import type { Listing } from "./listing";
import type { ListingSize } from "./listing-size";

export interface LeadItem
	extends Model<InferAttributes<LeadItem>, InferCreationAttributes<LeadItem>> {
	id: CreationOptional<number>;
	leadId: number;
	listingId: number;
	listingSizeId: number | null;
	price: number | null;
	wentOutAt: Date | null;
	cameBackAt: Date | null;
	holdState: CreationOptional<"none" | "held" | "kept" | "released" | "booked">;
	holdUntil: Date | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
	lead?: NonAttribute<Lead>;
	listing?: NonAttribute<Listing>;
	size?: NonAttribute<ListingSize>;
}

export function defineLeadItem(sequelize: Sequelize) {
	return sequelize.define<LeadItem>(
		"LeadItem",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			leadId: { type: DataTypes.INTEGER, allowNull: false },
			listingId: { type: DataTypes.INTEGER, allowNull: false },
			listingSizeId: { type: DataTypes.INTEGER },
			price: { type: DataTypes.INTEGER },
			wentOutAt: { type: DataTypes.DATE },
			cameBackAt: { type: DataTypes.DATE },
			holdState: {
				type: DataTypes.ENUM("none", "held", "kept", "released", "booked"),
			},
			holdUntil: { type: DataTypes.DATE },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "lead_items", underscored: true },
	);
}
