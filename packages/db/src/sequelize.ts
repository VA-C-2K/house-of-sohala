import pg from "pg";
import { Sequelize } from "sequelize";
import { defineVendor } from "./models/vendor";

export function createDb(url: string) {
	const sequelize = new Sequelize(url, {
		dialect: "postgres",
		dialectModule: pg,
		logging: false,
		pool: { max: 1, min: 0 },
	});

	return {
		sequelize,
		Vendor: defineVendor(sequelize),
	};
}

export type Db = ReturnType<typeof createDb>;
