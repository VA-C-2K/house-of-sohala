import { buildApp } from "./app";

const app = buildApp();

try {
	await app.listen({ port: Number(process.env.PORT ?? 8787), host: "0.0.0.0" });
} catch (error) {
	app.log.error(error);
	process.exit(1);
}
