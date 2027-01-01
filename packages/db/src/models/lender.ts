import {
	type LenderKind,
	type LenderPlan,
	type LenderStatus,
	lenderKinds,
	lenderPlans,
	lenderStatuses,
	type Team,
} from "@sohala/shared";
import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export interface Lender
	extends Model<InferAttributes<Lender>, InferCreationAttributes<Lender>> {
	id: CreationOptional<number>;
	kind: LenderKind;
	name: string;
	area: string;
	address: string;
	phone: string;
	whatsapp: string;
	lat: number | null;
	lng: number | null;
	coverPhotoKey: string | null;
	styles: CreationOptional<string[]>;
	teams: CreationOptional<Team[]>;
	profile: CreationOptional<Record<string, unknown>>;
	status: CreationOptional<LenderStatus>;
	approvedAt: Date | null;
	approvedBy: string | null;
	rejectReason: string | null;
	plan: CreationOptional<LenderPlan>;
	nextPlan: LenderPlan | null;
	planStartsOn: string | null;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
}

export function defineLender(sequelize: Sequelize) {
	return sequelize.define<Lender>(
		"Lender",
		{
			id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
			kind: { type: DataTypes.ENUM(...lenderKinds), allowNull: false },
			name: { type: DataTypes.TEXT, allowNull: false },
			area: { type: DataTypes.TEXT, allowNull: false },
			address: { type: DataTypes.TEXT, allowNull: false },
			phone: { type: DataTypes.TEXT, allowNull: false },
			whatsapp: { type: DataTypes.TEXT, allowNull: false },
			lat: { type: DataTypes.DOUBLE },
			lng: { type: DataTypes.DOUBLE },
			coverPhotoKey: { type: DataTypes.TEXT },
			styles: { type: DataTypes.ARRAY(DataTypes.TEXT) },
			teams: { type: DataTypes.JSONB },
			profile: { type: DataTypes.JSONB },
			status: { type: DataTypes.ENUM(...lenderStatuses) },
			approvedAt: { type: DataTypes.DATE },
			approvedBy: { type: DataTypes.UUID },
			rejectReason: { type: DataTypes.TEXT },
			plan: { type: DataTypes.ENUM(...lenderPlans) },
			nextPlan: { type: DataTypes.ENUM(...lenderPlans) },
			planStartsOn: { type: DataTypes.DATEONLY },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "lenders", underscored: true },
	);
}
