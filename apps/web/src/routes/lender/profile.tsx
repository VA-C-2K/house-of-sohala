import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { Photo } from "~/components/common/photo";
import { PreferencesCard } from "~/components/common/preferences-card";
import { RoleGate } from "~/components/common/role-gate";
import { isPhone, ShopFields } from "~/components/lender/shop-fields";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { Check, NoteField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAccess } from "~/hooks/use-access";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { shopPath } from "~/lib/paths";
import { photoFrom, photoProblem, uploadSide } from "~/lib/photo";
import { longDate } from "~/store/dates";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { LenderShop, ShopForm } from "~/store/types";
import type { Route } from "./+types/profile";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Your profile");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Profile lang={loaderData.lang} />
		</RoleGate>
	);
}

function Profile({ lang }: { lang: Lang }) {
	const { state, say, send } = useStore();
	const navigate = useNavigate();
	const { isOwner } = useAccess();
	const { lender } = state;
	if (!lender?.shop) {
		return <Navigate to={localePath(lang, "/lender")} replace />;
	}

	async function signOut() {
		if (await send({ type: "signOut" }))
			navigate(localePath(lang, "/account"), { viewTransition: true });
	}

	return (
		<>
			<PageTitle
				lang={lang}
				title={say("Your profile")}
				backTo="/lender/business"
			/>
			<div className="grid grid-cols-1 items-start gap-6 px-4 pb-4 lg:grid-cols-[2fr_1fr] lg:px-6">
				{isOwner && (
					<ProfileForm
						key={lender.shop.id}
						lang={lang}
						shop={lender.shop}
						pending={lender.status === "pending"}
						rejected={lender.status === "rejected"}
						reason={lender.rejectReason}
					/>
				)}
				<div className="flex flex-col gap-4">
					<PreferencesCard lang={lang} />
					<Actions>
						<Button onClick={signOut}>
							<Icon name="out" />
							{say("Sign out")}
						</Button>
					</Actions>
				</div>
			</div>
		</>
	);
}

type ProfileFormProps = {
	lang: Lang;
	shop: LenderShop;
	pending: boolean;
	rejected?: boolean;
	reason?: string;
};

function ProfileForm({
	lang,
	shop,
	pending,
	rejected,
	reason,
}: ProfileFormProps) {
	const { state, say } = useStore();
	const act = useAction();
	const { live } = state;
	const { id, packages, closedDays, ...others } = shop;
	const { privatePackages, bookedPackages, ...saved } = others;
	const [form, setForm] = useState<ShopForm>(saved);
	const [confirming, setConfirming] = useState(false);
	const service = isService(shop.category);
	const goesBack =
		!!live &&
		!pending &&
		(form.name.trim() !== shop.name ||
			(form.address ?? "") !== (shop.address ?? "") ||
			form.phone !== shop.phone ||
			(form.whatsapp || form.phone) !== (shop.whatsapp || shop.phone));
	const phoneChanged = form.phone !== shop.phone;
	const ready = form.name.trim() && (!phoneChanged || isPhone(form.phone));

	async function changeCover(files: FileList | null) {
		if (!files?.[0]) return;
		try {
			const photo = await photoFrom(files[0], live ? uploadSide : undefined);
			const others = (form.photos ?? []).slice(0, service ? undefined : -1);
			setForm({ ...form, photos: [...others, photo] });
		} catch (problem) {
			act.fail(photoProblem(problem, say));
		}
	}

	async function save() {
		await act.run({ type: "saveShop", shop: form });
	}

	return (
		<form
			className="flex flex-col gap-6"
			onSubmit={(event) => {
				event.preventDefault();
				if (goesBack) setConfirming(true);
				else save();
			}}
		>
			{rejected && (
				<p role="alert" className="rounded-xl bg-bad p-4 text-bad-text">
					{say(
						"An admin did not approve this profile. Fix it and send it again.",
					)}
					{reason && (
						<b className="mt-2 block">{say("Reason: {reason}", { reason })}</b>
					)}
				</p>
			)}
			{confirming && (
				<Sheet
					title={say("Send your profile for checking again?")}
					text={say(
						"A new shop name, address, phone or WhatsApp number hides your page until an admin checks it again.",
					)}
					onClose={() => setConfirming(false)}
				>
					<Actions>
						<Button onClick={() => setConfirming(false)}>
							{say("Cancel")}
						</Button>
						<Button
							variant="main"
							onClick={() => {
								setConfirming(false);
								save();
							}}
						>
							{say("Save and send")}
						</Button>
					</Actions>
				</Sheet>
			)}
			<div>
				<div className="relative">
					<Photo shape="cover" src={form.photos?.at(-1)} />
					<span className="absolute end-2 bottom-2">
						<label className={`${buttonVariants({ variant: "plain" })} w-12`}>
							<Icon name="edit" />
							<input
								type="file"
								accept="image/*"
								aria-label={say("Change cover photo")}
								onChange={(event) => changeCover(event.target.files)}
								className="absolute inset-0 cursor-pointer opacity-0"
							/>
						</label>
					</span>
				</div>
				<p className="mt-2 flex items-center gap-2 text-sm">
					<Icon name="shield" />
					{pending
						? say("Pending approval")
						: shop.approvedOn
							? say("Approved by an admin on {date}.", {
									date: longDate(shop.approvedOn, say),
								})
							: say("Approved by an admin")}
				</p>
			</div>
			<NoteField
				label={say("About")}
				value={form.about ?? ""}
				limit={300}
				onChange={(about) => setForm({ ...form, about })}
			/>
			<Check
				label={say("You may show my public Instagram posts.")}
				checked={form.showInstagram}
				onChange={(showInstagram) => setForm({ ...form, showInstagram })}
			/>
			<ShopFields shop={form} onChange={setForm} />
			<Actions>
				{!pending && (
					<Link
						to={localePath(lang, shopPath(shop))}
						className={buttonVariants({ variant: "plain" })}
					>
						{say("See as customer")}
					</Link>
				)}
				<Button
					type="submit"
					variant="main"
					disabled={!ready}
					status={act.status}
					busyText={say(rejected ? "Sending…" : "Saving…")}
					doneText={say(rejected ? "Sent" : "Saved")}
				>
					{say(rejected ? "Send again" : "Save profile")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</form>
	);
}
