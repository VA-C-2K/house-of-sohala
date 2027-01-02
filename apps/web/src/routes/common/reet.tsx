import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { OutfitGrid } from "~/components/customer/outfit-card";
import {
	Actions,
	Button,
	buttonVariants,
	IconButton,
} from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import type { Listing } from "~/lib/catalog";
import { getLang, type Lang, localePath, rupees, t } from "~/lib/i18n";
import { hiddenMeta } from "~/lib/page";
import { usePreferences } from "~/lib/preferences";
import { useSay } from "~/store/store";
import type { Route } from "./+types/reet";

export function loader({ params }: Route.LoaderArgs) {
	return { lang: getLang(params.lang) ?? "en" };
}
export const meta = () => hiddenMeta("Ask Reet");

const questions = {
	her: [
		"Bridal look for a wedding",
		"Haldi outfit with jewellery under ₹3,000",
		"Sangeet outfit under ₹3,500",
	],
	him: [
		"Groom look for a wedding under ₹5,000",
		"Sangeet outfit under ₹3,500",
		"Haldi kurta under ₹2,000",
	],
};

type Filters = {
	category: string | null;
	person: string | null;
	occasion: string | null;
	type: string | null;
	colour: string | null;
	maxPrice: number | null;
} | null;

type Answer = { filters: Filters; outfits: Listing[] };

type Message = {
	id: number;
	question: string;
	answer?: Answer;
	problem?: "limit" | "failed";
};

export default function Reet({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	const say = useSay();
	const { person } = usePreferences();
	const [messages, setMessages] = useState<Message[]>([]);
	const [question, setQuestion] = useState("");
	const end = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (messages.length > 0) {
			end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
		}
	}, [messages]);

	function update(id: number, change: Partial<Message>) {
		setMessages((list) =>
			list.map((item) => (item.id === id ? { ...item, ...change } : item)),
		);
	}

	async function ask(text: string, id = Date.now()) {
		const asked = text.trim();
		if (!asked) return;
		setQuestion("");
		setMessages((list) => [
			...list.filter((item) => item.id !== id),
			{ id, question: asked },
		]);
		try {
			const response = await fetch("/ask", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ question: asked }),
			});
			if (response.status === 429) return update(id, { problem: "limit" });
			if (!response.ok) return update(id, { problem: "failed" });
			update(id, { answer: await response.json<Answer>() });
		} catch {
			update(id, { problem: "failed" });
		}
	}

	return (
		<div className="mx-auto flex min-h-[calc(100svh-10.5rem)] max-w-2xl flex-col gap-4 px-4 pt-6 lg:-mb-6 lg:min-h-[calc(100svh-4rem)]">
			<h1 className="sr-only">{say("Ask Reet")}</h1>
			{messages.length === 0 && (
				<>
					<div className="flex items-center gap-4">
						<ReetFace />
						<div>
							<b>{say("Hii, I’m Reet")}</b>
							<p className="mt-2 text-muted text-sm">
								{say(
									"Tell me the event, who it is for and your budget. I will find matching outfits.",
								)}
							</p>
						</div>
					</div>
					<p className="mt-4 text-muted text-sm">{say("Try asking")}</p>
					<div className="flex flex-wrap gap-2">
						{questions[person].map((text) => (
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
						{message.answer && <Found answer={message.answer} lang={lang} />}
						{message.problem && (
							<>
								<p
									role="alert"
									className={
										message.problem === "limit"
											? "rounded-xl bg-soft p-4"
											: "rounded-xl bg-bad p-4 text-bad-text"
									}
								>
									{say(
										message.problem === "limit"
											? "Reet has reached its limit for now. Your message is kept. Try again a little later."
											: "Reet did not reply. Your message is kept. Try again.",
									)}
								</p>
								<Actions>
									<Button onClick={() => ask(message.question, message.id)}>
										{say("Try again")}
									</Button>
								</Actions>
							</>
						)}
						{!message.answer && !message.problem && (
							<p className="flex items-center gap-2 text-muted">
								<ReetFace /> {say("Reet is searching")}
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
						placeholder={say("Event, look or budget")}
						autoComplete="off"
						enterKeyHint="send"
						maxLength={300}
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

function Found({ answer, lang }: { answer: Answer; lang: Lang }) {
	const say = useSay();
	const text = t(lang);
	const { filters, outfits } = answer;
	const chips = [
		filters?.person === "her" ? text.her : null,
		filters?.person === "him" ? text.him : null,
		filters?.category === "clothes" ? text.clothes : null,
		filters?.category === "jewellery" ? text.jewellery : null,
		filters?.occasion
			? text.occasions[filters.occasion as "haldi"]?.name
			: null,
		filters?.type,
		filters?.colour,
		filters?.maxPrice
			? say("Under {price}", { price: rupees(filters.maxPrice) })
			: null,
	].filter(Boolean);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-start gap-2">
				<ReetFace />
				<p className="rounded-2xl rounded-es-sm bg-soft px-4 py-2">
					{say(
						outfits.length > 0
							? "Here is what I found"
							: "Nothing matches. Try another event, budget or colour.",
					)}
				</p>
			</div>
			{chips.length > 0 && (
				<ul className="flex flex-wrap gap-2">
					{chips.map((chip) => (
						<li
							key={chip}
							className="min-h-8 rounded-full px-3 py-1 text-sm ring-1 ring-line"
						>
							{chip}
						</li>
					))}
				</ul>
			)}
			{outfits.length > 0 ? (
				<OutfitGrid outfits={outfits} lang={lang} />
			) : (
				<Actions>
					<Link
						to={localePath(lang, "/search")}
						className={buttonVariants({ variant: "main" })}
					>
						{say("Search")}
					</Link>
				</Actions>
			)}
		</div>
	);
}
