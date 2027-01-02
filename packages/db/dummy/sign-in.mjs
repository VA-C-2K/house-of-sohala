import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { createServer } from "node:http";

const issuer = "http://127.0.0.1:9999/auth/v1";
const { privateKey, publicKey } = generateKeyPairSync("ec", {
	namedCurve: "P-256",
});
const key = {
	...publicKey.export({ format: "jwk" }),
	kid: "local",
	alg: "ES256",
	use: "sig",
};
const encode = (value) => Buffer.from(value).toString("base64url");
const decode = (value) => Buffer.from(value ?? "", "base64url").toString();

function session(email) {
	const hex = createHash("sha256").update(email).digest("hex");
	const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
	const now = Math.floor(Date.now() / 1000);
	const user = {
		id,
		aud: "authenticated",
		role: "authenticated",
		email,
		app_metadata: { provider: "google" },
		user_metadata: { full_name: email.split("@")[0] },
	};
	const head = `${encode(JSON.stringify({ alg: "ES256", typ: "JWT", kid: "local" }))}.${encode(JSON.stringify({ ...user, iss: issuer, sub: id, iat: now, exp: now + 3600 }))}`;
	const signature = sign("sha256", Buffer.from(head), {
		key: privateKey,
		dsaEncoding: "ieee-p1363",
	}).toString("base64url");
	return {
		access_token: `${head}.${signature}`,
		refresh_token: encode(email),
		token_type: "bearer",
		expires_in: 3600,
		expires_at: now + 3600,
		user,
	};
}

const page = (
	back,
) => `<!doctype html><meta name="viewport" content="width=device-width">
<title>Local sign-in</title>
<form style="max-width:20rem;margin:3rem auto;font:1rem system-ui;display:grid;gap:.5rem">
<h1>Local sign-in</h1>
<input type="hidden" name="redirect_to" value="${back.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}">
<input name="email" type="email" placeholder="any email">
<button style="justify-self:end">Continue</button>
<button style="justify-self:end" name="as" value="owner@example.com">Owner of the dummy shops</button>
<button style="justify-self:end" name="as" value="customer@example.com">Customer</button>
<button style="justify-self:end" name="as" value="admin@example.com">Admin</button>
</form>`;

async function body(request) {
	let text = "";
	for await (const chunk of request) text += chunk;
	return JSON.parse(text || "{}");
}

createServer(async (request, response) => {
	const url = new URL(request.url, issuer);
	const send = (status, value) => {
		response.writeHead(status, { "content-type": "application/json" });
		response.end(value ? JSON.stringify(value) : undefined);
	};
	if (url.pathname === "/auth/v1/.well-known/jwks.json") {
		return send(200, { keys: [key] });
	}
	if (url.pathname === "/auth/v1/authorize") {
		const back = url.searchParams.get("redirect_to") ?? "";
		if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(back)) {
			return send(400, { msg: "redirect_to must be on this computer" });
		}
		const email = (
			url.searchParams.get("as") || url.searchParams.get("email")
		)?.toLowerCase();
		if (!email) {
			response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
			return response.end(page(back));
		}
		const next = new URL(back);
		next.searchParams.set("code", encode(email));
		response.writeHead(302, { location: next.href });
		return response.end();
	}
	if (url.pathname === "/auth/v1/token") {
		const { auth_code, refresh_token } = await body(request);
		const email = decode(auth_code ?? refresh_token);
		return email ? send(200, session(email)) : send(400, { msg: "no code" });
	}
	if (url.pathname === "/auth/v1/logout") return send(204);
	send(404, { msg: "not found" });
}).listen(9999, "127.0.0.1", () =>
	console.log("Fake sign-in on http://127.0.0.1:9999"),
);
