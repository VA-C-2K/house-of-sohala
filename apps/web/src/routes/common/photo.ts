import { photoPathSchema } from "@sohala/shared";
import { callApi } from "~/lib/api.server";
import type { Route } from "./+types/photo";

export function loader({ params, context }: Route.LoaderArgs) {
	const key = photoPathSchema.safeParse(`${params.lenderId}/${params.name}`);
	if (!key.success) throw new Response("Not found", { status: 404 });
	return callApi(context, `/photos/${key.data}`);
}
