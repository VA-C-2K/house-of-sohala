import type { PublicFeedback, PublicReview, Rating } from "@sohala/shared";
import { useState } from "react";
import { Link } from "react-router";
import { PhotoPicker } from "~/components/lender/photo-picker";
import { ActionStatus } from "~/components/ui/action-status";
import {
	Actions,
	Button,
	buttonVariants,
	IconButton,
} from "~/components/ui/button";
import { NoteField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useSignedIn } from "~/hooks/use-likes";
import { photoPath } from "~/lib/catalog";
import { type Lang, localePath } from "~/lib/i18n";
import { dateOf, shortDate } from "~/store/dates";
import { useSay } from "~/store/store";
import type { Liked } from "~/store/types";

type FeedbackSectionProps = {
	kind: keyof Liked;
	target: number;
	name: string;
	lang: Lang;
	items?: PublicFeedback[];
	rating?: Rating;
};

type Draft = { stars: number; text: string; photos: string[] };

type Post = (draft: Draft) => Promise<(() => void) | undefined>;

export function FeedbackSection({
	kind,
	target,
	name,
	lang,
	items = [],
	rating,
}: FeedbackSectionProps) {
	const say = useSay();
	const isSignedIn = useSignedIn();
	const [isWriting, setIsWriting] = useState(false);
	const [isPosted, setIsPosted] = useState(false);

	return (
		<section className="flex flex-col gap-4">
			<h2 className="text-lg">{say("Customer feedback")}</h2>
			<Summary rating={rating} />
			<ul>
				{items.map((item) => (
					<LiveRow key={item.id} item={item} isSignedIn={isSignedIn} />
				))}
			</ul>
			{isPosted && (
				<ActionStatus note={say("Posted. It can take a minute to show.")} />
			)}
			{isSignedIn && (
				<div className="flex justify-end">
					<Button onClick={() => setIsWriting(true)}>
						{say("Write feedback")}
					</Button>
				</div>
			)}
			{!isSignedIn && <SignInLink lang={lang} />}
			{isWriting && (
				<LiveWrite
					kind={kind}
					target={target}
					name={name}
					onPosted={() => setIsPosted(true)}
					onClose={() => setIsWriting(false)}
				/>
			)}
		</section>
	);
}

function Summary({ rating }: { rating?: Rating }) {
	const say = useSay();
	if (!rating || rating.count === 0) {
		return (
			<p className="text-muted">
				{say("No feedback yet. Be the first to share how it went.")}
			</p>
		);
	}
	return (
		<p className="flex items-center gap-2">
			<Icon name="star" />
			<b>{rating.stars.toFixed(1)}</b>
			<span className="text-muted text-sm">
				{say("{count} feedback", { count: rating.count })}
			</span>
		</p>
	);
}

function SignInLink({ lang }: { lang: Lang }) {
	const say = useSay();
	return (
		<Link
			to={localePath(lang, "/account")}
			className={`${buttonVariants({ variant: "plain" })} self-end`}
		>
			{say("Sign in to write feedback")}
		</Link>
	);
}

export function ReviewList({ reviews }: { reviews: PublicReview[] }) {
	const say = useSay();
	if (reviews.length === 0) return null;
	return (
		<section>
			<h2 className="text-lg">{say("Reviews")}</h2>
			<ul>
				{reviews.map((item) => (
					<li
						key={`${item.name}-${item.date}`}
						className="flex flex-col gap-1 border-line border-b py-4 text-sm"
					>
						<b>{item.name}</b>
						<Stars count={item.rating} />
						{item.comment && <p>{item.comment}</p>}
					</li>
				))}
			</ul>
		</section>
	);
}

function Stars({ count }: { count: number }) {
	const say = useSay();
	return (
		<span className="flex items-center gap-1 text-sm">
			<span aria-hidden className="flex text-gold [&_svg]:fill-current">
				{Array.from({ length: count }, (_, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed list of stars
					<Icon key={index} name="star" />
				))}
			</span>
			<span>{say("{count} out of 5", { count })}</span>
		</span>
	);
}

type RowProps = {
	item: {
		name: string;
		itemName: string | null;
		booked: boolean;
		stars: number;
		text: string;
		photos: string[];
		date: string;
	};
	flag?: React.ReactNode;
	error: string;
	note: string;
};

function Row({ item, flag, error, note }: RowProps) {
	const say = useSay();
	return (
		<li className="flex flex-col gap-2 border-line border-b py-4 text-sm">
			<div className="flex items-center gap-2">
				<b className="grow">{item.name}</b>
				{item.booked && (
					<span className="rounded-full bg-pill px-2 py-1 text-xs">
						{say("Booked here")}
					</span>
				)}
				{flag}
			</div>
			{item.itemName && <p className="text-muted">{item.itemName}</p>}
			<Stars count={item.stars} />
			{item.text && <p>{item.text}</p>}
			{item.photos.length > 0 && (
				<ul className="flex flex-wrap gap-2">
					{item.photos.map((photo) => (
						<li key={photo}>
							<img
								src={photo}
								alt=""
								loading="lazy"
								className="h-28 w-21 rounded-sm bg-photo object-cover"
							/>
						</li>
					))}
				</ul>
			)}
			<p className="text-muted">
				{shortDate(dateOf(Date.parse(item.date)), say)}
			</p>
			<ActionStatus error={error} note={note} />
		</li>
	);
}

type LiveRowProps = { item: PublicFeedback; isSignedIn: boolean };

function LiveRow({ item, isSignedIn }: LiveRowProps) {
	const say = useSay();
	const [isReported, setIsReported] = useState(false);
	const [error, setError] = useState("");

	async function report() {
		setError("");
		const response = await fetch("/feedback", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ id: item.id }),
		}).catch(() => null);
		if (response?.ok) return setIsReported(true);
		setError(say("This did not save. Try again."));
	}

	return (
		<Row
			item={{
				name: item.name,
				itemName: item.itemName,
				booked: item.booked,
				stars: item.rating,
				text: item.comment ?? "",
				photos: item.photos.map(photoPath),
				date: item.date,
			}}
			error={error}
			note={isReported ? say("Reported. An admin will check it.") : ""}
			flag={
				isSignedIn && (
					<IconButton
						label={say("Report this feedback")}
						disabled={isReported}
						onClick={report}
					>
						<Icon name="flag" />
					</IconButton>
				)
			}
		/>
	);
}

type WriteProps = {
	kind: keyof Liked;
	target: number;
	name: string;
	onClose: () => void;
};

type LiveWriteProps = WriteProps & { onPosted: () => void };

function LiveWrite({ kind, target, name, onPosted, onClose }: LiveWriteProps) {
	const say = useSay();
	const [error, setError] = useState("");

	async function post({ stars, text, photos }: Draft) {
		setError("");
		const form = new FormData();
		form.set("kind", kind === "shops" ? "business" : "listing");
		form.set("id", String(target));
		form.set("rating", String(stars));
		if (text.trim()) form.set("comment", text.trim());
		for (const photo of photos) {
			form.append("photo", await (await fetch(photo)).blob(), "photo");
		}
		const response = await fetch("/feedback", {
			method: "POST",
			body: form,
		}).catch(() => null);
		if (!response) {
			setError(say("Reconnecting. Try again in a moment."));
			return;
		}
		if (!response.ok) {
			const data = await response
				.json<{ message?: string }>()
				.catch(() => ({ message: undefined }));
			setError(data.message ?? say("This did not save. Try again."));
			return;
		}
		return () => {
			onPosted();
			onClose();
		};
	}

	return (
		<WriteSheet
			name={name}
			hint={say("Photos you add are public. Anyone can see them.")}
			note={say("Posting again replaces your earlier feedback.")}
			error={error}
			post={post}
			onClose={onClose}
		/>
	);
}

type WriteSheetProps = {
	name: string;
	hint: string;
	note?: string;
	error: string;
	post: Post;
	onClose: () => void;
};

function WriteSheet({
	name,
	hint,
	note,
	error,
	post,
	onClose,
}: WriteSheetProps) {
	const say = useSay();
	const [stars, setStars] = useState(0);
	const [text, setText] = useState("");
	const [photos, setPhotos] = useState<string[]>([]);

	return (
		<Sheet title={say("How was it?")} text={name} onClose={onClose}>
			<fieldset className="flex">
				<legend className="sr-only">{say("Stars")}</legend>
				{[1, 2, 3, 4, 5].map((count) => (
					<label
						key={count}
						className={`press relative grid size-12 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-gold ${count <= stars ? "text-gold [&_svg]:fill-current" : "text-muted"}`}
					>
						<Icon name="star" />
						<input
							type="radio"
							name="feedback-stars"
							aria-label={say("{count} stars", { count })}
							checked={count === stars}
							onChange={() => setStars(count)}
							className="absolute inset-0 cursor-pointer opacity-0"
						/>
					</label>
				))}
			</fieldset>
			<NoteField
				label={say("Your feedback")}
				value={text}
				limit={300}
				onChange={setText}
			/>
			<PhotoPicker photos={photos} limit={3} hint={hint} onChange={setPhotos} />
			{note && <p className="text-muted text-sm">{note}</p>}
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					disabled={stars === 0}
					onClick={() => post({ stars, text, photos })}
				>
					{say("Post feedback")}
				</Button>
			</Actions>
			<ActionStatus error={error} />
		</Sheet>
	);
}
