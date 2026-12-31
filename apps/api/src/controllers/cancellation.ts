import { photoLimitBytes } from "@sohala/shared";
import type { Context } from "hono";
import { photoType } from "../services/photo";
import type { AppEnv } from "../types";

export async function readCancel(c: Context<AppEnv>) {
	const { proof, ...fields } = await c.req.parseBody().catch(() => ({
		proof: undefined,
	}));
	if (proof === undefined) return { fields, saveProof: async () => null };
	if (!(proof instanceof File) || proof.size > photoLimitBytes) {
		return null;
	}
	const bytes = await proof.arrayBuffer();
	const contentType = photoType(new Uint8Array(bytes));
	if (!contentType) return null;
	const saveProof = async () => {
		const key = `proof/${crypto.randomUUID()}`;
		await c.env.PHOTOS.put(key, bytes, { httpMetadata: { contentType } });
		return key;
	};
	return { fields, saveProof };
}
