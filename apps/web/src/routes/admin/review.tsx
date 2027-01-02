import { useState } from "react";
import { RoleGate } from "~/components/common/role-gate";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button } from "~/components/ui/button";
import { Sheet } from "~/components/ui/sheet";
import { useAction } from "~/hooks/use-action";
import { hiddenMeta, workPage } from "~/lib/page";
import { longDate } from "~/store/dates";
import { useStore } from "~/store/store";
import type { AdminCancellation, Feedback } from "~/store/types";
import type { Route } from "./+types/review";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Review");

export default function Page() {
	return (
		<RoleGate allow="admin">
			<Review />
		</RoleGate>
	);
}

type RowProps = {
	people: { lender: string; customer: string; ref: string };
	text: string;
	children: React.ReactNode;
};

function Row({ people, text, children }: RowProps) {
	const { say } = useStore();
	const { lender, customer, ref } = people;
	return (
		<li className="flex flex-wrap items-center gap-4 border-line border-b py-4">
			<div className="grow text-sm">
				<b>{say("{lender} and {customer}", { lender, customer })}</b>
				<p className="text-muted">{text}</p>
				<p className="text-muted">{ref}</p>
			</div>
			<div className="ms-auto flex flex-wrap justify-end gap-2">{children}</div>
		</li>
	);
}

type GroupProps = {
	title: string;
	text?: string;
	empty: string;
	children: React.ReactNode[];
};

function Group({ title, text, empty, children }: GroupProps) {
	const { say } = useStore();
	return (
		<section>
			<h2 className="text-lg">{say(title)}</h2>
			{text && <p className="mt-2 text-muted text-sm">{say(text)}</p>}
			<ul>
				{children}
				{children.length === 0 && (
					<li className="py-4 text-muted">{say(empty)}</li>
				)}
			</ul>
		</section>
	);
}

function Review() {
	const { state, say } = useStore();
	const act = useAction();
	const [open, setOpen] = useState<string | null>(null);
	const { admin } = state;
	if (!admin) return null;
	const { checks, cancellations, reports } = admin;
	const shown = cancellations.find(({ ref }) => ref === open);
	const check = async (ref: string, booked: boolean) =>
		!!(await act.run(
			{ type: "checkAnswer", ref, booked },
			{
				note: say(booked ? "Marked as booked" : "Marked as not booked"),
			},
		));

	return (
		<div className="grid grid-cols-1 items-start gap-6 px-4 py-4 lg:grid-cols-2 lg:px-6">
			<h1 className="sr-only">{say("Review")}</h1>
			<div className="lg:col-span-2 empty:hidden">
				<ActionStatus error={act.error} note={act.note} />
			</div>
			<Group title="Answers that differ" empty="All answers match.">
				{checks.map((item) => (
					<Row
						key={item.ref}
						people={item}
						text={`${say(lenderText[item.lenderSays ?? "none"])} ${say(customerText[item.customerSays ?? "none"])}`}
					>
						<Button onClick={() => check(item.ref, false)}>
							{say("Not booked")}
						</Button>
						<Button onClick={() => check(item.ref, true)}>
							{say("Booked")}
						</Button>
					</Row>
				))}
			</Group>
			<Group
				title="Cancellations to review"
				text="The other side never sees the note or the proof."
				empty="Nothing to review."
			>
				{cancellations.map((item) => (
					<Row
						key={item.ref}
						people={item}
						text={`${say(
							item.by === "customer"
								? "Cancelled by the customer"
								: "Cancelled by the lender",
						)}: ${say(item.reason)}`}
					>
						<Button onClick={() => setOpen(item.ref)}>
							{say("See proof")}
						</Button>
					</Row>
				))}
			</Group>
			{reports.length > 0 && (
				<Group
					title="Reported problems"
					text="Sent by customers from a shop or outfit page."
					empty=""
				>
					{reports.map(({ id, about, reason, note, feedbackId }) => (
						<li key={id} className="border-line border-b py-4 text-sm">
							<b>{about}</b>
							<p className="text-muted">{say(reason)}</p>
							{note && <p>{note}</p>}
							{feedbackId && (
								<ReportedFeedback
									item={state.feedback.find((item) => item.id === feedbackId)}
								/>
							)}
						</li>
					))}
				</Group>
			)}
			{shown && (
				<CancellationSheet item={shown} onClose={() => setOpen(null)} />
			)}
		</div>
	);
}

function ReportedFeedback({ item }: { item?: Feedback }) {
	const { say } = useStore();
	const act = useAction();
	if (!item) return null;
	return (
		<div className="mt-2 flex flex-col gap-2">
			{item.photos.length > 0 && (
				<ul className="flex flex-wrap gap-2">
					{item.photos.map((photo) => (
						<li key={photo}>
							<img
								src={photo}
								alt=""
								className="h-28 w-21 rounded-sm bg-photo object-cover"
							/>
						</li>
					))}
				</ul>
			)}
			<Actions>
				<Button onClick={() => act.run({ type: "dismissReport", id: item.id })}>
					{say("Keep feedback")}
				</Button>
				<Button
					variant="main"
					onClick={() => act.run({ type: "removeFeedback", id: item.id })}
				>
					{say("Remove feedback")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</div>
	);
}

type CancellationSheetProps = { item: AdminCancellation; onClose: () => void };

function CancellationSheet({ item, onClose }: CancellationSheetProps) {
	const { say } = useStore();
	const act = useAction();

	async function finish(approve: boolean) {
		const next = await act.run({
			type: "checkCancellation",
			ref: item.ref,
			approve,
		});
		return next ? onClose : undefined;
	}

	return (
		<Sheet
			title={say("Cancel this booking?")}
			text={`${item.item}, ${longDate(item.date, say)}, ${item.ref}`}
			onClose={onClose}
		>
			{item.proof ? (
				<img
					src={item.proof}
					alt={say("Proof")}
					className="max-h-72 w-full rounded-lg bg-photo object-contain"
				/>
			) : (
				<p className="text-muted">{say("No proof was added.")}</p>
			)}
			<p>{item.note || say("No note was added.")}</p>
			{item.customerSays && (
				<p className="text-muted text-sm">
					{say(
						item.customerSays === "yes"
							? "The customer says it was cancelled."
							: "The customer says it was not cancelled.",
					)}
				</p>
			)}
			<Actions>
				<Button onClick={() => finish(false)}>{say("Keep booking")}</Button>
				<Button variant="main" onClick={() => finish(true)}>
					{say("Approve cancellation")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}

const lenderText = {
	yes: "Lender: booked.",
	no: "Lender: not booked.",
	none: "Lender: no answer.",
};

const customerText = {
	yes: "Customer: booked.",
	no: "Customer: not booked.",
	none: "Customer: no answer.",
};
