import { Link } from "react-router";
import { RoleGate } from "~/components/common/role-gate";
import { BusinessSwitcher } from "~/components/lender/business-switcher";
import { PlanNote } from "~/components/lender/plan-note";
import { Icon } from "~/components/ui/icon";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { useStore } from "~/store/store";
import type { Route } from "./+types/business";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Business");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Business lang={loaderData.lang} />
		</RoleGate>
	);
}

const pages = [
	{
		name: "Numbers",
		about: "Views, contacts and what customers search for",
		icon: "chart",
		path: "/lender/numbers",
		notReady: true,
		ownerOnly: true,
	},
	{
		name: "Plan",
		about: "Your plan and bill",
		icon: "tag",
		path: "/lender/plan",
		ownerOnly: true,
	},
	{
		name: "Staff",
		about: "Add or remove people by Gmail address",
		icon: "account",
		path: "/lender/people",
		ownerOnly: true,
	},
	{
		name: "Excel",
		about: "Import items and bookings, or download your register",
		icon: "upload",
		path: "/lender/excel",
		ownerOnly: true,
	},
	{
		name: "Your profile",
		about: "What customers see, language and sign out",
		staffAbout: "Language and sign out",
		icon: "store",
		path: "/lender/profile",
	},
];

function Business({ lang }: { lang: Lang }) {
	const { say } = useStore();
	const { isOwner } = useAccess();
	const shown = pages.filter(
		({ ownerOnly, notReady }) => (isOwner || !ownerOnly) && !notReady,
	);
	return (
		<div className="flex max-w-2xl flex-col gap-4 px-4 py-4 lg:px-6">
			<h1 className="sr-only">{say("Business")}</h1>
			<PlanNote lang={lang} />
			<BusinessSwitcher />
			<ul>
				{shown.map(({ name, about, staffAbout = about, icon, path }) => (
					<li key={path} className="border-line border-b">
						<Link
							to={localePath(lang, path)}
							viewTransition
							className="press flex min-h-16 items-center gap-4 py-2"
						>
							<Icon name={icon} />
							<span className="grow">
								<b className="block">{say(name)}</b>
								<span className="block text-muted text-sm">
									{say(isOwner ? about : staffAbout)}
								</span>
							</span>
							<Icon name="next" />
						</Link>
					</li>
				))}
			</ul>
		</div>
	);
}
