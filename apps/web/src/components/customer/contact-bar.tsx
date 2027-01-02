import type { ContactResult, EnquiryResult } from "@sohala/shared";
import { useState } from "react";
import { Link } from "react-router";
import whatsappLogo from "~/assets/whatsapp.svg";
import { BottomBar } from "~/components/common/bottom-bar";
import { GoogleButton } from "~/components/common/google-button";
import {
	Actions,
	Button,
	buttonVariants,
	IconButton,
} from "~/components/ui/button";
import { TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { problemOf, send, skipped, useProfile } from "~/hooks/use-customer";
import { useEventDate } from "~/hooks/use-event-date";
import type { Listing } from "~/lib/catalog";
import { langOf, localePath } from "~/lib/i18n";
import { useSay } from "~/store/store";

type ContactBarProps = {
	lenderId: number;
	lenderName?: string;
	isArtist?: boolean;
	listing?: Listing;
};

type Step = "signIn" | "phone" | "sent" | null;

function withCountry(number: string) {
	const digits = number.replace(/\D/g, "");
	return digits.length === 10 ? `91${digits}` : digits;
}

export function ContactBar({
	lenderId,
	lenderName,
	isArtist,
	listing,
}: ContactBarProps) {
	const say = useSay();
	const { me, save } = useProfile();
	const { date, days, time, size: asked } = useEventDate();
	const [step, setStep] = useState<Step>(null);
	const [problem, setProblem] = useState("");
	const [result, setResult] = useState<EnquiryResult | null>(null);
	const [waiting, setWaiting] = useState("");
	const sizes = listing?.sizes ?? [];
	const size = sizes.length === 1 ? sizes[0] : asked;

	function missing() {
		if (!date) return "Choose your dates first.";
		if (isArtist && !listing) return "Choose a package first.";
		if (isArtist && !time) return "Choose your date and time first.";
		if (sizes.length > 1 && !sizes.includes(size))
			return "Choose a size first.";
		return "";
	}

	async function ask(action: "call" | "whatsapp" | "enquiry" | "cart") {
		setProblem("");
		if (me === undefined) return;
		if (me === null) return setStep("signIn");
		if (action === "cart") return addToCart();
		if (!me.phone) return setStep("phone");
		const gap = missing();
		if (gap) return setProblem(say(gap));
		setWaiting(action);
		const event = { date, days, ...(time && { time }) };
		const response =
			action === "enquiry" && listing
				? await send("enquiry", "POST", {
						...event,
						items: [{ listingId: listing.id, ...(size && { size }) }],
					})
				: await send("contact", "POST", {
						...event,
						channel: action,
						lenderId,
						...(listing && { listingId: listing.id }),
						...(size && { size }),
					});
		setWaiting("");
		if (!response.ok) return setProblem(say(await problemOf(response)));
		if (action === "enquiry") {
			setResult(await response.json<EnquiryResult>());
			return setStep("sent");
		}
		const found = await response.json<ContactResult>();
		window.location.href =
			action === "call"
				? `tel:+${withCountry(found.phone)}`
				: `https://wa.me/${withCountry(found.whatsapp || found.phone)}?text=${encodeURIComponent(
						say(
							"Hi, I saw {name} on House of Sohala. My booking number is {ref}.",
							{ name: listing?.name ?? lenderName ?? "", ref: found.ref },
						),
					)}`;
	}

	async function addToCart() {
		if (!listing || !me) return;
		const gap =
			sizes.length > 1 && !sizes.includes(size) ? "Choose a size first." : "";
		if (gap) return setProblem(say(gap));
		const item = { listingId: listing.id, ...(size && { size }) };
		const kept = me.cart.filter(
			({ listingId, size: old }) =>
				listingId !== item.listingId || old !== item.size,
		);
		const failed = await save({ cart: [...kept, item] });
		setProblem(failed ? say(failed) : say("Added to your list"));
	}

	return (
		<>
			<BottomBar>
				{problem && (
					<p role="status" className="px-2 pt-1 text-sm">
						{problem}
					</p>
				)}
				<div className="flex flex-wrap gap-2">
					<IconButton label={say("Call")} boxed onClick={() => ask("call")}>
						<Icon name="phone" />
					</IconButton>
					{listing && !isArtist && (
						<IconButton
							label={say("Add to your list")}
							boxed
							onClick={() => ask("cart")}
						>
							<Icon name="cart" />
						</IconButton>
					)}
					{listing && (
						<Button
							className="grow"
							pending={waiting === "enquiry"}
							onClick={() => ask("enquiry")}
						>
							{say("Send enquiry")}
						</Button>
					)}
					<Button
						variant="main"
						className="grow"
						pending={waiting === "whatsapp"}
						onClick={() => ask("whatsapp")}
					>
						<img src={whatsappLogo} alt="" width={24} height={24} />
						WhatsApp
					</Button>
				</div>
			</BottomBar>
			{step === "signIn" && (
				<Sheet
					title={say("Sign in to contact the shop")}
					text={say("We need your phone number so the shop can reach you.")}
					onClose={() => setStep(null)}
				>
					<Actions>
						<GoogleButton />
					</Actions>
				</Sheet>
			)}
			{step === "phone" && (
				<PhoneSheet onSave={save} onClose={() => setStep(null)} />
			)}
			{step === "sent" && result && (
				<Sent result={result} onClose={() => setStep(null)} />
			)}
		</>
	);
}

type PhoneSheetProps = {
	onSave: (body: { phone: string }) => Promise<string>;
	onClose: () => void;
};

export function PhoneSheet({ onSave, onClose }: PhoneSheetProps) {
	const say = useSay();
	const [phone, setPhone] = useState("");
	const [error, setError] = useState("");
	const digits = phone.replace(/\D/g, "");
	return (
		<Sheet
			title={say("Your phone number")}
			text={say("The shop sees this number when you contact them.")}
			onClose={onClose}
		>
			<TextField
				label={say("Phone number")}
				inputMode="numeric"
				autoComplete="tel"
				value={phone}
				error={error}
				onChange={setPhone}
			/>
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					disabled={digits.length < 10}
					onClick={async () => {
						const failed = await onSave({ phone: digits });
						if (!failed) return onClose;
						setError(say(failed));
					}}
				>
					{say("Save")}
				</Button>
			</Actions>
		</Sheet>
	);
}

function Sent({
	result,
	onClose,
}: {
	result: EnquiryResult;
	onClose: () => void;
}) {
	const say = useSay();
	const lang = langOf(location.pathname);
	return (
		<Sheet
			title={say(result.sent.length > 0 ? "Enquiry sent" : "Enquiry not sent")}
			onClose={onClose}
		>
			{result.sent.length > 0 && (
				<p>{say("The shop will reply in your bookings.")}</p>
			)}
			{result.skipped.length > 0 && (
				<ul className="text-sm">
					{result.skipped.map(({ listingId, reason }) => (
						<li key={listingId}>{say(skipped[reason])}</li>
					))}
				</ul>
			)}
			<Actions>
				<Button onClick={onClose}>{say("Close")}</Button>
				{result.sent.length > 0 && (
					<Link
						to={localePath(lang, "/bookings")}
						className={buttonVariants({ variant: "main" })}
					>
						{say("My bookings")}
					</Link>
				)}
			</Actions>
		</Sheet>
	);
}
