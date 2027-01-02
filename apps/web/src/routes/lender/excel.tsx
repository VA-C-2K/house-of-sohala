import { useState } from "react";
import { Navigate } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { RoleGate } from "~/components/common/role-gate";
import { ExcelImport } from "~/components/lender/excel-import";
import { PlanNote } from "~/components/lender/plan-note";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button } from "~/components/ui/button";
import { Choice } from "~/components/ui/choice";
import { Icon } from "~/components/ui/icon";
import { useAccess } from "~/hooks/use-access";
import type { ImportKind } from "~/lib/excel-rows";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { dateOf } from "~/store/dates";
import { useStore } from "~/store/store";
import type { Lead } from "~/store/types";
import type { Route } from "./+types/excel";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Excel");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Excel lang={loaderData.lang} />
		</RoleGate>
	);
}

function Excel({ lang }: { lang: Lang }) {
	const { say } = useStore();
	const { isOwner, isReadOnly } = useAccess();
	const [kind, setKind] = useState<ImportKind>("items");
	if (!isOwner) {
		return <Navigate to={localePath(lang, "/lender/business")} replace />;
	}
	return (
		<>
			<PageTitle lang={lang} title={say("Excel")} backTo="/lender/business" />
			<div className="flex max-w-3xl flex-col gap-6 px-4 pb-4 lg:px-6">
				<PlanNote lang={lang} />
				<Download />
				{!isReadOnly && (
					<section className="flex flex-col gap-4 border-line border-t pt-6">
						<h2 className="text-lg">{say("Import from Excel")}</h2>
						<div className="self-start">
							<Choice
								label={say("What do you want to import?")}
								options={["items", "bookings"]}
								names={{ items: say("Items"), bookings: say("Bookings") }}
								value={kind}
								onChange={setKind}
							/>
						</div>
						<ExcelImport key={kind} kind={kind} />
					</section>
				)}
			</div>
		</>
	);
}

function Download() {
	const { state, say } = useStore();
	const [problem, setProblem] = useState("");

	async function download() {
		setProblem("");
		const { lender, now } = state;
		if (!lender) return;
		try {
			const { registerSheets } = await import("~/lib/excel-rows");
			const { saveFile, writeXlsx } = await import("~/lib/spreadsheet");
			const leads = [];
			let before = 0;
			do {
				const response = await fetch(`/export?before=${before}`);
				if (!response.ok) throw new Error(`Export failed: ${response.status}`);
				const page = await response.json<{
					leads: Lead[];
					next: number | null;
				}>();
				leads.push(...page.leads);
				before = page.next ?? 0;
			} while (before);
			const file = writeXlsx(registerSheets({ ...lender, leads }, say));
			saveFile(`register-${dateOf(now)}.xlsx`, file);
		} catch (error) {
			console.error(error);
			setProblem(say("The file did not open. Try again."));
		}
	}

	return (
		<section className="flex flex-col gap-4">
			<h2 className="text-lg">{say("Download your register")}</h2>
			<p className="text-muted text-sm">
				{say("One Excel file with your items, bookings and payments.")}
			</p>
			<Actions>
				<Button onClick={download}>
					<Icon name="download" />
					{say("Download Excel")}
				</Button>
			</Actions>
			<ActionStatus error={problem} />
		</section>
	);
}
