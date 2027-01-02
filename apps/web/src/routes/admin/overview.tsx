import { useState } from "react";
import { useNavigate } from "react-router";
import instagramLogo from "~/assets/instagram.svg";
import { Photo } from "~/components/common/photo";
import { PreferencesCard } from "~/components/common/preferences-card";
import { RoleGate } from "~/components/common/role-gate";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button } from "~/components/ui/button";
import { NoteField } from "~/components/ui/form";
import { Sheet } from "~/components/ui/sheet";
import { type Act, useAction } from "~/hooks/use-action";
import { type Lang, localePath, rupees } from "~/lib/i18n";
import { kindNames } from "~/lib/lister-options";
import { hiddenMeta, workPage } from "~/lib/page";
import { longDate } from "~/store/dates";
import { kindOf } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Applicant } from "~/store/types";
import type { Route } from "./+types/overview";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Super admin");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="admin">
			<Overview lang={loaderData.lang} />
		</RoleGate>
	);
}

function Overview({ lang }: { lang: Lang }) {
	const { state, say, send } = useStore();
	const act = useAction();
	const navigate = useNavigate();
	const { admin } = state;
	if (!admin) return null;

	async function signOut() {
		if (await send({ type: "signOut" }))
			navigate(localePath(lang, "/account"), { viewTransition: true });
	}

	return (
		<div className="flex flex-col gap-6 px-4 py-4 lg:px-6">
			<h1 className="sr-only">{say("Overview")}</h1>
			<section>
				<h2 className="text-lg">{say("Waiting for approval")}</h2>
				<ActionStatus error={act.error} note={act.note} />
				<ul>
					{admin.applicants.map((applicant) => (
						<ApplicantRow key={applicant.id} applicant={applicant} act={act} />
					))}
					{admin.applicants.length === 0 && (
						<li className="py-4 text-muted">{say("Nobody is waiting.")}</li>
					)}
				</ul>
			</section>
			<PreferencesCard lang={lang} />
			<Actions>
				<Button onClick={signOut}>{say("Sign out")}</Button>
			</Actions>
		</div>
	);
}

type ApplicantRowProps = { applicant: Applicant; act: Act };

function ApplicantRow({ applicant, act }: ApplicantRowProps) {
	const { say } = useStore();
	const [open, setOpen] = useState(false);
	const [rejecting, setRejecting] = useState(false);
	const [reason, setReason] = useState("");
	const { id, name, category, area, sent, photos, instagram, phone, items } =
		applicant;
	const check = async (approve: boolean, why?: string) =>
		!!(await act.run(
			{ type: "checkApplicant", id, approve, reason: why },
			{
				note: say(approve ? "{name} approved" : "{name} rejected", { name }),
			},
		));

	return (
		<li className="flex flex-wrap items-center gap-4 border-line border-b py-4">
			<div className="grow text-sm">
				<b>{name}</b>
				<p className="text-muted">
					{say(kindNames[kindOf(category)])}, {say(area)}
				</p>
				<p className="text-muted">{longDate(sent, say)}</p>
			</div>
			<div className="ms-auto flex flex-wrap justify-end gap-2">
				{(photos.length > 0 || instagram || items?.length) && (
					<Button
						aria-label={say("See work of {name}", { name })}
						onClick={() => setOpen(true)}
					>
						{say(instagram ? "{count} posts" : "{count} photos", {
							count: photos.length,
						})}
					</Button>
				)}
				<Button
					aria-label={say("Reject {name}", { name })}
					onClick={() => setRejecting(true)}
				>
					{say("Reject")}
				</Button>
				<Button
					aria-label={say("Approve {name}", { name })}
					onClick={() => check(true)}
				>
					{say("Approve")}
				</Button>
			</div>
			{rejecting && (
				<Sheet
					title={say("Reject {name}", { name })}
					text={say("The shop will see this reason.")}
					onClose={() => setRejecting(false)}
				>
					<NoteField
						label={say("Reason")}
						value={reason}
						limit={300}
						onChange={setReason}
					/>
					<Actions>
						<Button onClick={() => setRejecting(false)}>{say("Cancel")}</Button>
						<Button
							variant="main"
							disabled={!reason.trim()}
							onClick={async () => {
								if (await check(false, reason.trim())) setRejecting(false);
							}}
						>
							{say("Reject")}
						</Button>
					</Actions>
				</Sheet>
			)}
			{open && (
				<Sheet title={name} onClose={() => setOpen(false)}>
					{instagram && (
						<p className="flex items-center gap-2 font-bold text-sm">
							<img src={instagramLogo} alt="Instagram" width={24} height={24} />
							{instagram}
						</p>
					)}
					{phone && (
						<p className="text-sm">
							{say("Phone")}: <a href={`tel:${phone}`}>{phone}</a>
						</p>
					)}
					<ul className="grid grid-cols-3 gap-1">
						{photos.map((photo) => (
							<li key={photo}>
								<Photo shape="square" src={photo} />
							</li>
						))}
					</ul>
					{items?.map((item) => (
						<div
							key={item.photos[0] ?? item.name}
							className="flex flex-col gap-2 text-sm"
						>
							<p>
								<b>{item.name}</b> {item.price !== null && rupees(item.price)}
							</p>
							<ul className="grid grid-cols-3 gap-1">
								{item.photos.map((photo) => (
									<li key={photo}>
										<Photo shape="square" src={photo} />
									</li>
								))}
							</ul>
						</div>
					))}
				</Sheet>
			)}
		</li>
	);
}
