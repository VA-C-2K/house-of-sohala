import { Link, Navigate } from "react-router";
import { BarList, NumberCharts } from "~/components/common/number-charts";
import { PageTitle } from "~/components/common/page-title";
import { Photo } from "~/components/common/photo";
import { RoleGate } from "~/components/common/role-gate";
import { Actions, buttonVariants } from "~/components/ui/button";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, notReady } from "~/lib/page";
import { useStore } from "~/store/store";
import type { LenderNumbers } from "~/store/types";
import type { Route } from "./+types/numbers";

export const loader = () => notReady();
export const meta = () => hiddenMeta("Numbers");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<NumbersPage lang={loaderData.lang} />
		</RoleGate>
	);
}

function NumbersPage({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const { isOwner } = useAccess();
	const numbers = state.lender?.numbers;
	if (!isOwner) {
		return <Navigate to={localePath(lang, "/lender/business")} replace />;
	}
	return (
		<>
			<PageTitle lang={lang} title={say("Numbers")} backTo="/lender/business" />
			<div className="flex flex-col gap-4 px-4 pb-4 lg:px-6">
				{numbers ? (
					<NumbersView lang={lang} numbers={numbers} />
				) : (
					<div className="flex max-w-2xl flex-col gap-4">
						<p>{say("Numbers come with the Full plan.")}</p>
						<Actions>
							<Link
								to={localePath(lang, "/lender/plan")}
								className={buttonVariants({ variant: "main" })}
							>
								{say("See plans")}
							</Link>
						</Actions>
					</div>
				)}
			</div>
		</>
	);
}

type NumbersViewProps = { lang: Lang; numbers: LenderNumbers };

function NumbersView({ lang, numbers }: NumbersViewProps) {
	const { say } = useStore();
	return (
		<>
			<NumberCharts measures={numbers.measures}>
				<div className="rounded-xl p-4 text-sm ring-1 ring-line">
					<span className="text-muted">{say("Live listings")}</span>
					<b className="block text-xl">{numbers.liveListings}</b>
					<span className="text-muted">
						{say("{count} all out", { count: numbers.offListings })}
					</span>
				</div>
			</NumberCharts>
			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
				<section>
					<h2 className="text-lg">{say("What to do next")}</h2>
					<ul>
						{numbers.ideas.map((idea) => (
							<li
								key={idea.title}
								className="flex items-center gap-4 border-line border-b py-4"
							>
								<div className="grow text-sm">
									<b>{say(idea.title)}</b>
									<p className="text-muted">{say(idea.text)}</p>
								</div>
								<Link
									to={localePath(lang, idea.to)}
									className={buttonVariants({ variant: "plain" })}
								>
									{say(idea.button)}
								</Link>
							</li>
						))}
					</ul>
				</section>
				<div className="flex flex-col gap-6">
					{numbers.viewed.length > 0 && (
						<section>
							<h2 className="text-lg">{say("Most viewed this week")}</h2>
							<ul>
								{numbers.viewed.map(({ name, photo, views, taps }) => (
									<li
										key={name}
										className="flex items-center gap-4 border-line border-b py-4 text-sm"
									>
										<Photo shape="thumb" src={photo} />
										<div>
											<b>{name}</b>
											<p className="text-muted">
												{say("{views} views, {taps} taps", { views, taps })}
											</p>
										</div>
									</li>
								))}
							</ul>
						</section>
					)}
					<BarList title="Searched near you this week" rows={numbers.asked} />
				</div>
			</div>
		</>
	);
}
