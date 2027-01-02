import {
	createServerClient,
	parseCookieHeader,
	serializeCookieHeader,
} from "@supabase/ssr";

export function createAuth(request: Request, env: Env) {
	const cookies: string[] = [];
	const headers: Record<string, string> = {};
	const client = createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
		cookieOptions: {
			httpOnly: true,
			secure: new URL(request.url).protocol === "https:",
		},
		cookies: {
			getAll: () => parseCookieHeader(request.headers.get("Cookie") ?? ""),
			setAll: (list, cacheHeaders) => {
				for (const { name, value, options } of list) {
					cookies.push(serializeCookieHeader(name, value, options));
				}
				Object.assign(headers, cacheHeaders);
			},
		},
	});

	async function token() {
		const { data } = await client.auth.getSession();
		return data.session?.access_token ?? null;
	}

	function addCookies(response: Response) {
		if (cookies.length === 0) return response;
		const next = new Response(response.body, response);
		for (const cookie of cookies) next.headers.append("Set-Cookie", cookie);
		for (const [name, value] of Object.entries(headers)) {
			next.headers.set(name, value);
		}
		return next;
	}

	return { client, token, addCookies };
}

export type Auth = ReturnType<typeof createAuth>;

export function safeNext(next: string | null) {
	return next?.startsWith("/") && !next.startsWith("//") ? next : "/account";
}
