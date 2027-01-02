import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { areaFor } from "~/components/common/navigation";
import { PageTitle } from "~/components/common/page-title";
import { RoleGate } from "~/components/common/role-gate";
import { LineRow } from "~/components/customer/line-row";
import { ActionStatus } from "~/components/ui/action-status";
import {
	Actions,
	Button,
	buttonVariants,
	IconButton,
} from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { type Lang, localePath, plainPath, rupees } from "~/lib/i18n";
import { hiddenMeta, notReady } from "~/lib/page";
import { usePreferences } from "~/lib/preferences";
import { lineCost } from "~/store/rules";
import { useStore } from "~/store/store";
import type { ReetReply, Role } from "~/store/types";
import type { Route } from "./+types/reet";

export const loader = () => notReady();
export const meta = () => hiddenMeta("Ask Reet");

const questions = {
	her: [
		"Bridal look for a wedding",
		"Haldi outfit with jewellery under ₹3,000",
		"What do I need for a sangeet?",
		"How does the deposit work?",
	],
	him: [
		"Groom look for a wedding under ₹5,000",
		"Sangeet outfit under ₹3,500",
		"How does the deposit work?",
	],
	lender: [
		"Write a description for my first listing",
		"What needs my attention?",
		"How do I get more WhatsApp taps?",
	],
	admin: [
		"Summarise pending lenders",
		"How close are we to the launch gate?",
		"Draft a message to Zari asking for photos",
	],
};

const hello = {
	customer: {
		text: "I’ll help you put a full look together. Tell me the event, date and budget.",
		hint: "Event, look or budget",
	},
	lender: {
		text: "I’ll help with listing descriptions, stock and tips to get more taps. I do not see customer names or numbers.",
		hint: "Ask about your listings",
	},
	admin: {
		text: "I’ll summarise lenders, check the launch gate and draft messages. You approve, reject and send.",
		hint: "Ask about lenders or launch",
	},
};

type Message = {
	id: number;
	question: string;
	reply?: ReetReply;
	failed?: boolean;
};

export default function Page({ loaderData }: Route.ComponentProps) {
	const area = areaFor(plainPath(useLocation().pathname));
	const reet = <Reet lang={loaderData.lang} area={area} />;
	return area === "customer" ? reet : <RoleGate allow={area}>{reet}</RoleGate>;
}

function Reet({ lang, area }: { lang: Lang; area: Role }) {
	const { say, send } = useStore();
	const { person } = usePreferences();
	const [messages, setMessages] = useState<Message[]>([]);
	const [question, setQuestion] = useState("");
	const end = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (messages.length > 0) {
			end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
		}
	}, [messages]);

	async function ask(text: string, id = Date.now()) {
		if (!text.trim()) return;
		setQuestion("");
		setMessages((list) => [
			...list.filter((item) => item.id !== id),
			{ id, question: text },
		]);
		const result = await send({
			type: "ask",
			question: text,
			person,
			lang,
			area,
		});
		setMessages((list) =>
			list.map((item) =>
				item.id === id
					? { ...item, reply: result?.reply, failed: !result }
					: item,
			),
		);
	}

	return (
		<div className="mx-auto flex min-h-[calc(100svh-10.5rem)] max-w-2xl flex-col gap-4 px-4 pt-6 lg:-mb-6 lg:min-h-[calc(100svh-4rem)]">
			{area === "lender" ? (
				<div className="-mx-4 -mt-6">
					<PageTitle
						lang={lang}
						title={say("Ask Reet")}
						backTo="/lender/business"
					/>
				</div>
			) : (
				<h1 className="sr-only">{say("Ask Reet")}</h1>
			)}
			{messages.length === 0 && (
				<>
					<div className="flex items-center gap-4">
						<ReetFace />
						<div>
							<b>{say("Hii, I’m Reet")}</b>
							<p className="mt-2 text-muted text-sm">{say(hello[area].text)}</p>
						</div>
					</div>
					<p className="mt-4 text-muted text-sm">{say("Try asking")}</p>
					<div className="flex flex-wrap gap-2">
						{questions[area === "customer" ? person : area].map((text) => (
							<button
								key={text}
								type="button"
								onClick={() => ask(say(text))}
								className="press min-h-12 cursor-pointer rounded-full px-4 text-start text-sm ring-1 ring-line"
							>
								{say(text)}
							</button>
						))}
					</div>
				</>
			)}
			<div aria-live="polite" className="flex flex-col gap-6">
				{messages.map((message) => (
					<div key={message.id} className="flex flex-col gap-4">
						<p className="ms-12 self-end rounded-2xl rounded-ee-sm bg-selected px-4 py-2">
							{message.question}
						</p>
						{message.reply && <Answer reply={message.reply} lang={lang} />}
						{message.failed && (
							<>
								<p className="rounded-xl bg-bad p-4 text-bad-text">
									{say("Reet did not reply. Your message is kept. Try again.")}
								</p>
								<Actions>
									<Button onClick={() => ask(message.question, message.id)}>
										{say("Try again")}
									</Button>
								</Actions>
							</>
						)}
						{!message.reply && !message.failed && (
							<p className="flex items-center gap-2 text-muted">
								<ReetFace /> {say("Reet is writing")}
							</p>
						)}
					</div>
				))}
			</div>
			<div ref={end} className="scroll-mb-48" />
			<div className="sticky bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.5rem)] z-5 mt-auto rounded-3xl bg-page lg:bottom-0 lg:rounded-none lg:pb-6">
				<p className="px-2 pb-2 text-muted text-sm">
					{say("Questions may be processed by Google. Reet can make mistakes.")}
				</p>
				<form
					className="flex gap-2 rounded-3xl bg-menu p-2 shadow-soft ring-1 ring-line"
					onSubmit={(event) => {
						event.preventDefault();
						ask(question);
					}}
				>
					{messages.length > 0 && (
						<IconButton
							label={say("New chat")}
							boxed
							onClick={() => setMessages([])}
						>
							<Icon name="edit" />
						</IconButton>
					)}
					<input
						type="text"
						aria-label={say("Message Reet")}
						placeholder={say(hello[area].hint)}
						autoComplete="off"
						enterKeyHint="send"
						value={question}
						onChange={(event) => setQuestion(event.target.value)}
						className="field min-w-0"
					/>
					<Button type="submit" variant="main" disabled={!question.trim()}>
						{say("Send")}
					</Button>
				</form>
			</div>
		</div>
	);
}

function ReetFace() {
	return (
		<span className="grid size-12 shrink-0 place-items-center rounded-full bg-button text-on-brand">
			<Icon name="ask" />
		</span>
	);
}

function Answer({ reply, lang }: { reply: ReetReply; lang: Lang }) {
	const { state, say, change } = useStore();
	const [copied, setCopied] = useState(false);
	const [problem, setProblem] = useState("");
	const { lines = [], rows, draft, link } = reply;
	const total = lines.reduce(
		(sum, line) => sum + lineCost(line, state.days),
		0,
	);
	const missing = lines.filter(
		(line) => !state.cart.some(({ name }) => name === line.name),
	);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-start gap-2">
				<ReetFace />
				<p className="rounded-2xl rounded-es-sm bg-soft px-4 py-2">
					{say(reply.text)}
				</p>
			</div>
			{lines.length > 0 && (
				<>
					<ul className="border-line border-t">
						{lines.map((line) => (
							<li
								key={line.name}
								className="flex items-center gap-4 border-line border-b py-4"
							>
								<LineRow line={line} />
							</li>
						))}
					</ul>
					<p>
						<span className="text-muted text-sm">{say("Look total")}</span>{" "}
						<b>{rupees(total)}</b>
					</p>
					<p className="text-muted text-sm">
						{say("Price and stock read from the listings just now.")}
					</p>
				</>
			)}
			{rows && (
				<ul className="border-line border-t">
					{rows.map((row) => (
						<li
							key={row.title}
							className="flex items-center gap-4 border-line border-b py-4 text-sm"
						>
							<Icon name={row.icon} />
							<div>
								<b>{say(row.title)}</b>
								<p className="text-muted">{say(row.text)}</p>
							</div>
						</li>
					))}
				</ul>
			)}
			{draft && (
				<div className="rounded-xl p-4 ring-1 ring-line">
					<p className="text-muted text-sm">{say("Draft")}</p>
					<p className="mt-2">{draft}</p>
				</div>
			)}
			<Actions>
				{draft && (
					<Button
						status={copied ? "saved" : undefined}
						busyText={say("Copying…")}
						doneText={say("Copied")}
						onClick={async () => {
							try {
								await navigator.clipboard.writeText(draft);
								setProblem("");
								setCopied(true);
								setTimeout(() => setCopied(false), 2000);
							} catch {
								setProblem(
									say("Copy did not work. Select the text and copy it."),
								);
							}
						}}
					>
						{say("Copy")}
					</Button>
				)}
				{reply.resting && (
					<Link
						to={localePath(lang, "/search")}
						className={buttonVariants({ variant: "main" })}
					>
						{say("Search")}
					</Link>
				)}
				{link && (
					<Link
						to={localePath(lang, link.to)}
						className={buttonVariants({ variant: "plain" })}
					>
						{say(link.text)}
					</Link>
				)}
				{lines.length > 0 && (
					<Button
						variant="main"
						disabled={missing.length === 0}
						onClick={() =>
							change((saved) => {
								saved.cart.push(...missing);
							})
						}
					>
						{say(missing.length > 0 ? "Add all to cart" : "In cart")}
					</Button>
				)}
			</Actions>
			<ActionStatus error={problem} />
		</div>
	);
}
