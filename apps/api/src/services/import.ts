import type { Db, Transaction } from "@sohala/db";
import { apiError, type ErrorCode, type ImportResult } from "@sohala/shared";
import { z } from "zod";

export async function importRows<T>(
	{ sequelize }: Db,
	{ rows, save }: { rows: unknown[]; save: boolean },
	schema: z.ZodType<T>,
	add: (row: T, transaction: Transaction) => Promise<ErrorCode | null>,
): Promise<ImportResult> {
	const transaction = await sequelize.transaction();
	const problems: ImportResult["problems"] = [];
	try {
		for (const [row, value] of rows.entries()) {
			const parsed = schema.safeParse(value);
			if (!parsed.success) {
				const message = z.prettifyError(parsed.error);
				problems.push({ row, ...apiError("invalid", message) });
				continue;
			}
			const code = await add(parsed.data, transaction);
			if (code) problems.push({ row, ...apiError(code) });
		}
		if (save) await transaction.commit();
		else await transaction.rollback();
	} catch (error) {
		await transaction.rollback();
		throw error;
	}
	return { saved: save, good: rows.length - problems.length, problems };
}
