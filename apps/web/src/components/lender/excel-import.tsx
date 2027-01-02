import { useState } from "react";
import { ActionStatus } from "~/components/ui/action-status";
import { Badge } from "~/components/ui/badge";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { useAccess } from "~/hooks/use-access";
import { useAction } from "~/hooks/use-action";
import type { CheckedRow, ImportKind } from "~/lib/excel-rows";
import { dateOf } from "~/store/dates";
import { useStore } from "~/store/store";

const mostRows = 500;

type Checked = { fileName: string; missing: string[]; rows: CheckedRow[] };

export function ExcelImport({ kind }: { kind: ImportKind }) {
	const { state, say } = useStore();
	const act = useAction();
	const { room } = useAccess();
	const [checked, setChecked] = useState<Checked | null>(null);
	const { lender } = state;
	const shop = lender?.shop;
	if (!lender || !shop) return null;
	const good = checked?.rows.filter(({ problem }) => !problem) ?? [];
	const wrong = checked?.rows.filter(({ problem }) => problem) ?? [];

	async function getTemplate() {
		if (!shop) return;
		try {
			const { templateFor } = await import("~/lib/excel-rows");
			const { saveFile, writeXlsx } = await import("~/lib/spreadsheet");
			saveFile(
				`${kind}-template.xlsx`,
				writeXlsx(templateFor(kind, shop, say)),
			);
		} catch (error) {
			console.error(error);
			act.fail(say("The file did not open. Try again."));
		}
	}

	async function check(file?: File) {
		if (!file || !lender || !shop) return;
		setChecked(null);
		act.tell("");
		try {
			const { checkRows } = await import("~/lib/excel-rows");
			const { readSheet } = await import("~/lib/spreadsheet");
			const rows = await readSheet(file);
			if (rows.length > mostRows + 1) {
				act.fail(
					say("Use up to {count} rows in one file.", { count: mostRows }),
				);
				return;
			}
			const today = dateOf(state.now);
			const options = { kind, lender: { ...lender, shop }, room, today, say };
			setChecked({ fileName: file.name, ...checkRows(rows, options) });
		} catch (error) {
			console.error(error);
			act.fail(say("This file did not open. Use an .xlsx or .csv file."));
		}
	}

	async function save() {
		const saved = await act.run(
			{
				type: "import",
				listings: good.flatMap(({ listing }) => listing ?? []),
				packages: good.flatMap(({ pack }) => pack ?? []),
				bookings: good.flatMap(({ booking }) => booking ?? []),
				numbers: good.map(({ number }) => number),
			},
			{ note: say("{count} rows saved", { count: good.length }) },
		);
		if (saved) return () => setChecked(null);
	}

	return (
		<div className="flex flex-col gap-4">
			<p className="text-muted text-sm">
				{say(
					kind === "items"
						? "Fill our template, one item in each row. Imported items are private until you show them."
						: "Fill our template, one item in each row. Only bookings that are not over yet.",
				)}
			</p>
			<Actions>
				<Button onClick={getTemplate}>
					<Icon name="download" />
					{say("Get the template")}
				</Button>
				<label
					className={`${buttonVariants({ variant: checked ? "plain" : "main" })} has-focus-visible:outline-2 has-focus-visible:outline-gold`}
				>
					<Icon name="upload" />
					{say("Choose a file")}
					<input
						type="file"
						accept=".xlsx,.csv"
						aria-label={say("Choose a file")}
						onChange={(event) => {
							check(event.target.files?.[0]);
							event.target.value = "";
						}}
						className="absolute inset-0 cursor-pointer opacity-0"
					/>
				</label>
			</Actions>
			{checked && checked.missing.length > 0 && (
				<p role="alert" className="rounded-xl bg-bad p-4 text-bad-text text-sm">
					{say("Use our template. These columns are missing: {names}", {
						names: checked.missing.join(", "),
					})}
				</p>
			)}
			{checked && checked.missing.length === 0 && (
				<>
					<div role="status" className="text-sm">
						<b className="break-words">{checked.fileName}</b>
						<p>
							{say("{good} rows are ready, {wrong} rows need a change.", {
								good: good.length,
								wrong: wrong.length,
							})}
						</p>
					</div>
					<ul className="border-line border-t">
						{[...wrong, ...good].map((row) => (
							<PreviewRow key={row.number} row={row} />
						))}
					</ul>
					<Actions>
						<Button onClick={() => setChecked(null)}>{say("Cancel")}</Button>
						<Button variant="main" disabled={good.length === 0} onClick={save}>
							{say(good.length === 1 ? "Save 1 row" : "Save {count} rows", {
								count: good.length,
							})}
						</Button>
					</Actions>
				</>
			)}
			<ActionStatus error={act.error} note={act.note} />
		</div>
	);
}

function PreviewRow({ row }: { row: CheckedRow }) {
	const { say } = useStore();
	const { number, title, text, problem } = row;
	return (
		<li className="flex items-start gap-4 border-line border-b py-3 text-sm">
			<span className="w-14 shrink-0 text-muted">
				{say("Row {number}", { number })}
			</span>
			<span className="min-w-0 grow">
				<b className="block break-words">{title || say("No name")}</b>
				<span className="block break-words text-muted">{text}</span>
				{problem && (
					<span className="mt-1 flex items-center gap-2 text-bad-text">
						<Icon name="alert" />
						{problem}
					</span>
				)}
			</span>
			<span className="shrink-0">
				<Badge variant={problem ? "bad" : "good"}>
					{say(problem ? "Not saved" : "Ready")}
				</Badge>
			</span>
		</li>
	);
}
