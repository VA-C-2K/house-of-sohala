import type { Me } from "@sohala/shared";
import { Form, Link, useLocation } from "react-router";
import { GoogleButton } from "~/components/common/google-button";
import { NotificationsRow } from "~/components/common/notifications-row";
import { PreferencesCard } from "~/components/common/preferences-card";
import { Actions, Button } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { useLikes } from "~/hooks/use-likes";
import { getMe } from "~/lib/api.server";
import { getLang, type Lang, localePath, t } from "~/lib/i18n";
import { submitAfterForgetting } from "~/lib/push";
import { pageMeta } from "~/lib/seo";
import { useSay } from "~/store/store";
import type { Route } from "./+types/account";

export async function loader({ params, request, context }: Route.LoaderArgs) {
	return {
		lang: getLang(params.lang) ?? "en",
		origin: new URL(request.url).origin,
		me: context.auth ? await getMe(context) : undefined,
	};
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [];
	const { lang, origin } = loaderData;
	return pageMeta({
		origin,
		lang,
		path: "/account",
		title: `${t(lang).account} | House of Sohala`,
		description: t(lang).intro,
		hidden: true,
	});
}

export default function Account({ loaderData }: Route.ComponentProps) {
	const { lang, me } = loaderData;
	return (
		<>
			<h1 className="sr-only">{t(lang).account}</h1>
			<div className="grid grid-cols-1 items-start gap-6 px-4 py-4 lg:grid-cols-2 lg:px-6">
				{me !== undefined && <LiveProfile lang={lang} me={me} />}
				<PreferencesCard lang={lang}>
					{me !== undefined && <LiveShortcuts lang={lang} />}
					{me && <NotificationsRow />}
				</PreferencesCard>
				<LegalLinks lang={lang} />
			</div>
		</>
	);
}

const homes = {
	customer: { path: "/bookings", icon: "cal", text: "My bookings" },
	lender: { path: "/lender", icon: "chart", text: "Open dashboard" },
	admin: { path: "/admin", icon: "chart", text: "Open overview" },
};

const rowClass =
	"press flex min-h-14 w-full cursor-pointer items-center gap-4 border-line border-b text-start last:border-0";

type LiveProfileProps = { lang: Lang; me: Me | null };

function LiveProfile({ lang, me }: LiveProfileProps) {
	const say = useSay();
	const { pathname } = useLocation();

	if (!me) {
		return (
			<section className="flex flex-col gap-4">
				<b>{say("Sign in to see your enquiries")}</b>
				<p className="text-muted text-sm">
					{say("You can browse without signing in.")}
				</p>
				<Actions>
					<GoogleButton />
				</Actions>
			</section>
		);
	}

	const links = [
		homes.customer,
		...(me.lenders.length > 0
			? [homes.lender]
			: [
					{
						path: "/list-your-shop",
						icon: "plus",
						text: "List your shop or service",
					},
				]),
		...(me.isAdmin ? [homes.admin] : []),
	];

	return (
		<section>
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-2">
				<div className="min-w-0">
					<b>{me.name}</b>
					<p className="break-all text-muted text-sm">{me.email}</p>
				</div>
				<Form
					method="post"
					action="/auth/sign-out"
					reloadDocument
					onSubmit={submitAfterForgetting}
				>
					<input type="hidden" name="next" value={pathname} />
					<Button type="submit">{say("Sign out")}</Button>
				</Form>
			</div>
			{links.map(({ path, icon, text }) => (
				<Link
					key={path}
					to={localePath(lang, path)}
					viewTransition
					className={rowClass}
				>
					<Icon name={icon} />
					<span className="grow">{say(text)}</span>
					<Icon name="next" />
				</Link>
			))}
		</section>
	);
}

function LegalLinks({ lang }: { lang: Lang }) {
	const { legal } = t(lang);
	return (
		<nav>
			<Link to={localePath(lang, "/privacy")} className={rowClass}>
				<Icon name="shield" />
				<span className="grow">{legal.privacyTitle}</span>
				<Icon name="next" />
			</Link>
			<Link to={localePath(lang, "/terms")} className={rowClass}>
				<Icon name="list" />
				<span className="grow">{legal.termsTitle}</span>
				<Icon name="next" />
			</Link>
		</nav>
	);
}

function LikedRow({ lang, count }: { lang: Lang; count: number }) {
	const say = useSay();
	return (
		<Link to={localePath(lang, "/liked")} viewTransition className={rowClass}>
			<Icon name="heart" />
			<span className="grow">{say("Liked")}</span>
			<span className="text-muted text-sm">{count || ""}</span>
			<Icon name="next" />
		</Link>
	);
}

function LiveShortcuts({ lang }: { lang: Lang }) {
	const { listings, businesses } = useLikes();
	return <LikedRow lang={lang} count={listings.length + businesses.length} />;
}
