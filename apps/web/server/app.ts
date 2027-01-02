import { createRequestHandler } from "react-router";
import { type Auth, createAuth } from "../src/lib/auth.server";
import { firstVisitRedirect } from "../src/lib/first-visit";

declare module "react-router" {
	export interface AppLoadContext {
		cloudflare: {
			env: Env;
			ctx: ExecutionContext;
		};
		auth: Auth | null;
		visitor: string | null;
	}
}

const requestHandler = createRequestHandler(
	() => import("virtual:react-router/server-build"),
	import.meta.env.MODE,
);

export default {
	async fetch(request, env, ctx) {
		const toLanguage = firstVisitRedirect(request);
		if (toLanguage) return toLanguage;
		const auth = env.SUPABASE_URL ? createAuth(request, env) : null;
		const response = await requestHandler(request, {
			cloudflare: { env, ctx },
			auth,
			visitor: request.headers.get("CF-Connecting-IP"),
		});
		return auth ? auth.addCookies(response) : response;
	},
} satisfies ExportedHandler<Env>;
