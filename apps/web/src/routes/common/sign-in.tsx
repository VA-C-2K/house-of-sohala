import { Link, redirect } from "react-router";
import { GoogleButton } from "~/components/common/google-button";
import { PageTitle } from "~/components/common/page-title";
import { Actions, buttonVariants } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { getMe } from "~/lib/api.server";
import { getLang, localePath } from "~/lib/i18n";
import { hiddenMeta } from "~/lib/page";
import { useSay } from "~/store/store";
import type { Route } from "./+types/sign-in";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	const lang = getLang(params.lang);
	if (!lang || !context.auth) throw new Response("Not found", { status: 404 });
	if (await getMe(context)) throw redirect(localePath(lang, "/account"));
	const failed = new URL(request.url).searchParams.has("failed");
	return { lang, failed };
}
export const meta = () => hiddenMeta("Sign in");

export default function SignIn({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	const failed = "failed" in loaderData && loaderData.failed;
	const say = useSay();
	return (
		<div className="max-w-xl">
			<PageTitle
				lang={lang}
				title={say("Store and artist sign in")}
				backTo="/account"
			/>
			<div className="flex flex-col gap-6 px-4 lg:px-6">
				<p className="text-muted">
					{say("See your leads and listings. No password to remember.")}
				</p>
				{failed && (
					<p role="alert" className="flex items-center gap-2 text-bad-text">
						<Icon name="alert" />
						{say("Sign in did not finish. Try again.")}
					</p>
				)}
				<div className="flex flex-col gap-4">
					<Actions>
						<GoogleButton next={localePath(lang, "/account")} />
					</Actions>
					<p className="text-muted text-sm">
						{say("Google shares only your name, email and photo.")}
					</p>
				</div>
				<Actions>
					<span className="text-muted">{say("New here?")}</span>
					<Link
						to={localePath(lang, "/list-your-shop")}
						className={buttonVariants({ variant: "plain" })}
					>
						{say("Create shop account")}
					</Link>
				</Actions>
			</div>
		</div>
	);
}
