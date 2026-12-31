import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface ListingSize
	extends Model<
		InferAttributes<ListingSize>,
		InferCreationAttributes<ListingSize>
	> {
	id: CreationOptional<number>;
	listingId: number;
	size: CreationOptional<string>;
	pieces: CreationOptional<number>;
	isAvailable: CreationOptional<boolean>;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
}

export function defineListingSize(sequelize: Sequelize) {
	return sequelize.define<ListingSize>(
		"ListingSize",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			listingId: { type: DataTypes.INTEGER, allowNull: false },
			size: { type: DataTypes.TEXT },
			pieces: { type: DataTypes.SMALLINT },
			isAvailable: { type: DataTypes.BOOLEAN },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "listing_sizes", underscored: true },
	);
}
