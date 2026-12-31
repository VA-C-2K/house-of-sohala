import { tokenClaimsSchema } from "@sohala/shared";
import { createMiddleware } from "hono/factory";
import { jwk } from "hono/jwk";
import { signIn } from "../services/user";
import type { AppEnv } from "../types";

const jwksCache = {
	method: "GET",
	cf: { cacheEverything: true, cacheTtl: 600 },
};

export const verifyToken = createMiddleware<AppEnv>((c, next) => {
	const issuer = `${c.env.SUPABASE_URL}/auth/v1`;
	const verify = jwk(
		{
			jwks_uri: `${issuer}/.well-known/jwks.json`,
			alg: ["ES256", "RS256"],
			verification: { iss: issuer, aud: "authenticated" },
		},
		jwksCache,
	);
	return verify(c, next);
});

export const withUser = createMiddleware<AppEnv>(async (c, next) => {
	const claims = tokenClaimsSchema.safeParse(c.var.jwtPayload);
	if (!claims.success) {
		return c.json({ message: "Sign in with Google" }, 403);
	}
	c.set("user", await signIn(c.var.db, claims.data));
	await next();
});
