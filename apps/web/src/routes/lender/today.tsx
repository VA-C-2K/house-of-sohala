import { Link, Navigate } from "react-router";
import { RoleGate } from "~/components/common/role-gate";
import { BookingMoves } from "~/components/lender/item-moves";
import { LeadRow } from "~/components/lender/lead-row";
import { useLeadSheet } from "~/components/lender/lead-sheet";
import { MonthResult } from "~/components/lender/month-result";
import { PlanNote } from "~/components/lender/plan-note";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath, rupees } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { dateOf, longDate } from "~/store/dates";
import {
	isOverdue,
	isToCollect,
	jobsOn,
	jobText,
	moneyOf,
} from "~/store/register";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { BookingItem, Lead } from "~/store/types";
import type { Route } from "./+types/today";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Today");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Today lang={loaderData.lang} />
		</RoleGate>
	);
}

function Today({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const { open, addPayment, sheet } = useLeadSheet();
	const { lender } = state;
	if (!lender) return null;
	if (lender.status === "new" || !lender.shop) {
		return <Navigate to={localePath(lang, "/list-your-shop")} replace />;
	}
	const today = dateOf(state.now);
	const { leads, shop } = lender;
	const isPending = lender.status === "pending";
	const waiting = leads.filter((lead) => lead.needsReply);
	const earlier = leads.filter(
		(lead) => lead.channel !== "Shop" && !lead.needsReply,
	);
	const jobs = jobsOn(leads, today);
	const owing = leads.filter((lead) => isToCollect(lead, today));

	return (
		<div className="flex flex-col gap-6 px-4 py-4 lg:px-6">
			<h1 className="text-lg">{longDate(today, say)}</h1>
			<PlanNote lang={lang} />
			{isPending && <Pending lang={lang} />}
			{lender.status === "rejected" && (
				<Link
					to={localePath(lang, "/lender/profile")}
					className="press rounded-xl bg-bad p-4 text-bad-text"
				>
					{say(
						"An admin did not approve this profile. Fix it and send it again.",
					)}
					{lender.rejectReason && (
						<b className="mt-2 block">
							{say("Reason: {reason}", { reason: lender.rejectReason })}
						</b>
					)}
				</Link>
			)}
			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
				{waiting.length > 0 && (
					<LeadList title="Needs your reply" leads={waiting} onOpen={open} />
				)}
				{isService(shop.category) ? (
					<section>
						<h2 className="text-lg">{say("Jobs today")}</h2>
						{jobs.length === 0 && (
							<p className="py-4 text-muted">{say("No jobs today.")}</p>
						)}
						<ul>
							{jobs.map(({ lead, job }) => (
								<li
									key={`${lead.ref}-${job.start}-${job.teamId}`}
									className="border-line border-b"
								>
									<LeadRow
										lead={lead}
										when={jobText(job, shop.teams)}
										onOpen={() => open(lead.ref)}
									/>
								</li>
							))}
						</ul>
					</section>
				) : (
					<ItemLists leads={leads} today={today} onOpen={open} />
				)}
				{owing.length > 0 && (
					<ToCollect leads={owing} onOpen={open} onAdd={addPayment} />
				)}
				<MonthResult />
				{earlier.length > 0 && (
					<LeadList title="Earlier leads" leads={earlier} onOpen={open} />
				)}
			</div>
			{sheet}
		</div>
	);
}

type ItemListsProps = {
	leads: Lead[];
	today: string;
	onOpen: (ref: string) => void;
};

function ItemLists({ leads, today, onOpen }: ItemListsProps) {
	const { say } = useStore();
	const act = useAction();
	const status = <ActionStatus error={act.error} note={act.note} />;
	const lists = [
		{
			title: "Overdue",
			fits: (lead: Lead, item: BookingItem) => isOverdue(lead, item, today),
		},
		{
			title: "Going out today",
			fits: ({ out }: Lead, { outOn }: BookingItem) => !outOn && out <= today,
		},
		{
			title: "Coming back today",
			fits: ({ back }: Lead, { outOn, backOn }: BookingItem) =>
				!!outOn && !backOn && back === today,
		},
	].map(({ title, fits }) => ({
		title,
		bookings: leads.flatMap((lead) => {
			const items = lead.items.filter((item) => fits(lead, item));
			return lead.isActive && items.length > 0 ? [{ lead, items }] : [];
		}),
	}));
	const shown = lists.filter(({ bookings }) => bookings.length > 0);

	if (shown.length === 0) {
		return (
			<div className="flex flex-col gap-2">
				<p className="py-4 text-muted">
					{say("Nothing goes out or comes back today.")}
				</p>
				{status}
			</div>
		);
	}
	return (
		<div className="flex flex-col gap-6">
			{status}
			{shown.map(({ title, bookings }) => (
				<section key={title}>
					<h2 className="text-lg">{say(title)}</h2>
					<ul>
						{bookings.map(({ lead, items }) => (
							<BookingMoves
								key={lead.ref}
								lead={lead}
								items={items}
								act={act}
								onOpen={() => onOpen(lead.ref)}
							/>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}

type ToCollectProps = {
	leads: Lead[];
	onOpen: (ref: string) => void;
	onAdd: (ref: string) => void;
};

function ToCollect({ leads, onOpen, onAdd }: ToCollectProps) {
	const { say } = useStore();
	return (
		<section>
			<h2 className="text-lg">{say("To collect")}</h2>
			<ul>
				{leads.map((lead) => (
					<li
						key={lead.ref}
						className="flex items-center gap-4 border-line border-b py-2 text-sm"
					>
						<button
							type="button"
							onClick={() => onOpen(lead.ref)}
							className="press min-h-12 min-w-0 grow cursor-pointer text-start"
						>
							<b className="block">{lead.customer}</b>
							<span className="text-muted">
								{say("{price} left to pay", {
									price: rupees(moneyOf(lead).balance),
								})}
							</span>
						</button>
						<Button
							variant="main"
							aria-label={say("Received from {name}", { name: lead.customer })}
							onClick={() => onAdd(lead.ref)}
						>
							{say("Received")}
						</Button>
					</li>
				))}
			</ul>
		</section>
	);
}

type LeadListProps = {
	title: string;
	leads: Lead[];
	onOpen: (ref: string) => void;
};

function LeadList({ title, leads, onOpen }: LeadListProps) {
	const { say } = useStore();
	return (
		<section>
			<h2 className="text-lg">{say(title)}</h2>
			<ul>
				{leads.map((lead) => (
					<li key={lead.ref} className="border-line border-b">
						<LeadRow lead={lead} onOpen={() => onOpen(lead.ref)} />
					</li>
				))}
			</ul>
		</section>
	);
}

function Pending({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const count =
		(state.lender?.listings.length ?? 0) +
		(state.lender?.shop?.packages?.length ?? 0);
	return (
		<div className="flex max-w-2xl flex-col gap-4">
			<div className="rounded-xl bg-warn p-4 text-warn-text">
				<b>{say("Pending approval")}</b>
				<p>
					{say(
						"An admin checks your photos. Your listings go live after that.",
					)}
				</p>
			</div>
			<div className="flex flex-col gap-2">
				<p className="text-muted text-sm">
					{count > 0
						? say(count === 1 ? "1 item added" : "{count} items added", {
								count,
							})
						: say("Add your items now, so everything is ready on day one.")}
				</p>
				<Actions>
					<Link
						to={localePath(lang, "/lender/add?what=item")}
						className={buttonVariants({ variant: "main" })}
					>
						<Icon name="plus" />
						{say(count > 0 ? "Add more" : "Add your first item")}
					</Link>
				</Actions>
			</div>
		</div>
	);
}
