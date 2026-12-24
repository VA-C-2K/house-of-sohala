import {
	type VendorCategory,
	type VendorStatus,
	vendorCategories,
	vendorStatuses,
} from "@sohala/shared";
import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	Model,
} from "sequelize";
import { sequelize } from "../sequelize";

export class Vendor extends Model<
	InferAttributes<Vendor>,
	InferCreationAttributes<Vendor>
> {
	declare id: CreationOptional<number>;
	declare name: string;
	declare category: VendorCategory;
	declare phone: string;
	declare area: string;
	declare status: CreationOptional<VendorStatus>;
	declare createdAt: CreationOptional<Date>;
	declare updatedAt: CreationOptional<Date>;
}

Vendor.init(
	{
		id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
		name: { type: DataTypes.STRING, allowNull: false },
		category: {
			type: DataTypes.ENUM(...vendorCategories),
			allowNull: false,
		},
		phone: { type: DataTypes.STRING, allowNull: false },
		area: { type: DataTypes.STRING, allowNull: false },
		status: {
			type: DataTypes.ENUM(...vendorStatuses),
			allowNull: false,
			defaultValue: "pending",
		},
		createdAt: DataTypes.DATE,
		updatedAt: DataTypes.DATE,
	},
	{ sequelize, tableName: "vendors" },
);
