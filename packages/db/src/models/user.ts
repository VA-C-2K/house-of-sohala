import type { Like } from "@sohala/shared";
import {
	type CreationOptional,
	DataTypes,
	type InferAttributes,
	type InferCreationAttributes,
	type Model,
	type Sequelize,
} from "sequelize";

export type PushSub = {
	endpoint: string;
	keys: { p256dh: string; auth: string };
};

export interface User
	extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
	id: string;
	email: string;
	name: string;
	phone: string | null;
	isAdmin: CreationOptional<boolean>;
	cart: CreationOptional<unknown[]>;
	pushSubs: CreationOptional<PushSub[]>;
	likes: CreationOptional<Like[]>;
	isDemo: CreationOptional<boolean>;
	createdAt: CreationOptional<Date>;
	updatedAt: CreationOptional<Date>;
}

export function defineUser(sequelize: Sequelize) {
	return sequelize.define<User>(
		"User",
		{
			id: { type: DataTypes.UUID, primaryKey: true },
			email: { type: DataTypes.TEXT, allowNull: false },
			name: { type: DataTypes.TEXT, allowNull: false },
			phone: { type: DataTypes.TEXT },
			isAdmin: { type: DataTypes.BOOLEAN },
			cart: { type: DataTypes.JSONB },
			pushSubs: { type: DataTypes.JSONB },
			likes: { type: DataTypes.JSONB },
			isDemo: { type: DataTypes.BOOLEAN },
			createdAt: DataTypes.DATE,
			updatedAt: DataTypes.DATE,
		},
		{ tableName: "users", underscored: true },
	);
}
