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
	type Model,
	type Sequelize,
} from "sequelize";

export interface Vendor
	extends Model<InferAttributes<Vendor>, InferCreationAttributes<Vendor>> {
	id: CreationOptional<number>;
	name: string;
	category: VendorCategory;
	phone: string;
	area: string;
	status: CreationOptional<VendorStatus>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
}

export function defineVendor(sequelize: Sequelize) {
	return sequelize.define<Vendor>(
		"Vendor",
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
		{ tableName: "vendors" },
	);
}
