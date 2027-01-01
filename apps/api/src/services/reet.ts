import { occasions, vendorCategories } from "@sohala/shared";
import { z } from "zod";
import type { AppEnv } from "../types";

const workersModel = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const geminiModel = "gemini-3.5-flash-lite";

const text = z.string().trim().min(1).max(40).nullable().catch(null);
const filterSchema = z.object({
	category: z.enum(vendorCategories).nullable().catch(null),
	person: z.enum(["her", "him"]).nullable().catch(null),
	occasion: z.enum(occasions).nullable().catch(null),
	type: text,
	colour: text,
	maxPrice: z.number().int().positive().nullable().catch(null),
});

export type Filters = z.output<typeof filterSchema>;

const instructions = `Turn the question about wedding wear into search filters.
Answer with JSON only, with these keys, using null when the question does not say:
category: one of ${vendorCategories.join(", ")}
person: her or him
occasion: one of ${occasions.join(", ")}
type: one English word for the item, such as lehenga or sherwani
colour: one English colour word
maxPrice: highest price in rupees as a number`;

async function askWorkers({ AI }: AppEnv["Bindings"], question: string) {
	const { response } = await AI.run(workersModel, {
		messages: [
			{ role: "system", content: instructions },
			{ role: "user", content: question },
		],
		response_format: {
			type: "json_schema",
			json_schema: z.toJSONSchema(filterSchema, { io: "input" }),
		},
		max_tokens: 200,
	});
	return typeof response === "string" ? JSON.parse(response) : response;
}

async function askGemini(key: string, question: string) {
	const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`;
	const reply = await fetch(url, {
		method: "POST",
		headers: { "content-type": "application/json", "x-goog-api-key": key },
		body: JSON.stringify({
			systemInstruction: { parts: [{ text: instructions }] },
			contents: [{ role: "user", parts: [{ text: question }] }],
		}),
		signal: AbortSignal.timeout(8000),
	});
	if (!reply.ok) throw new Error(`Gemini ${reply.status}`);
	const data = (await reply.json()) as {
		candidates: { content: { parts: { text: string }[] } }[];
	};
	const answer = data.candidates[0]?.content.parts[0]?.text ?? "";
	return JSON.parse(
		answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1),
	);
}

export async function readFilters(
	env: AppEnv["Bindings"],
	question: string,
): Promise<Filters | null> {
	const key = env.GEMINI_API_KEY;
	const sources = [() => askWorkers(env, question)];
	if (key) sources.push(() => askGemini(key, question));
	for (const ask of sources) {
		try {
			return filterSchema.parse(await ask());
		} catch (error) {
			console.error(error);
		}
	}
	return null;
}
