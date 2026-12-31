import { type VendorCategory, vendorCategories } from "@sohala/shared";
import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type NonAttribute,
	type Sequelize,
} from "sequelize";
import type { ListingSize } from "./listing-size";

export interface Listing
	extends Model<InferAttributes<Listing>, InferCreationAttributes<Listing>> {
	id: CreationOptional<number>;
	lenderId: number;
	name: string;
	person: "her" | "him" | "both" | null;
	type: string | null;
	work: string | null;
	colour: string | null;
	category: VendorCategory;
	code: string | null;
	isPrivate: CreationOptional<boolean>;
	price: number | null;
	worth: number | null;
	deposit: number | null;
	note: string | null;
	venue: "venue" | "studio" | "both" | null;
	included: CreationOptional<string[]>;
	occasions: CreationOptional<string[]>;
	photos: CreationOptional<string[]>;
	status: CreationOptional<"live" | "paused" | "removed">;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
	sizes?: NonAttribute<ListingSize[]>;
}

export function defineListing(sequelize: Sequelize) {
	return sequelize.define<Listing>(
		"Listing",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			lenderId: { type: DataTypes.INTEGER, allowNull: false },
			name: { type: DataTypes.TEXT, allowNull: false },
			person: { type: DataTypes.ENUM("her", "him", "both") },
			type: { type: DataTypes.TEXT },
			work: { type: DataTypes.TEXT },
			colour: { type: DataTypes.TEXT },
			category: { type: DataTypes.ENUM(...vendorCategories), allowNull: false },
			code: { type: DataTypes.TEXT },
			isPrivate: { type: DataTypes.BOOLEAN },
			price: { type: DataTypes.INTEGER },
			worth: { type: DataTypes.INTEGER },
			deposit: { type: DataTypes.INTEGER },
			note: { type: DataTypes.TEXT },
			venue: { type: DataTypes.ENUM("venue", "studio", "both") },
			included: { type: DataTypes.ARRAY(DataTypes.TEXT) },
			occasions: { type: DataTypes.ARRAY(DataTypes.TEXT) },
			photos: { type: DataTypes.ARRAY(DataTypes.TEXT) },
			status: { type: DataTypes.ENUM("live", "paused", "removed") },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "listings", underscored: true },
	);
}
