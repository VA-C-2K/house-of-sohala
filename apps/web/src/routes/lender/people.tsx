import { useState } from "react";
import { Navigate } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { RoleGate } from "~/components/common/role-gate";
import { DeletedRow } from "~/components/lender/deleted-row";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, IconButton } from "~/components/ui/button";
import { TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAccess } from "~/hooks/use-access";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { useStore } from "~/store/store";
import type { Member } from "~/store/types";
import type { Route } from "./+types/people";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Staff");

const gmail = /^[a-z0-9.+_-]+@gmail\.com$/;

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<People lang={loaderData.lang} />
		</RoleGate>
	);
}

function People({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const { isReadOnly } = useAccess();
	const [leaving, setLeaving] = useState<Member | null>(null);
	const members = state.lender?.members;
	if (!members) {
		return <Navigate to={localePath(lang, "/lender/business")} replace />;
	}
	const onBasic = state.lender?.onBasic;
	const deleted = (state.lender?.deleted ?? []).filter(
		({ kind }) => kind === "member",
	);
	return (
		<>
			<PageTitle lang={lang} title={say("Staff")} backTo="/lender/business" />
			<div className="flex max-w-2xl flex-col gap-6 px-4 pb-4 lg:px-6">
				<p className="text-muted text-sm">
					{say(
						"Staff handle bookings, the calendar, items out and back, and payments. They do not see your plan or numbers, and cannot delete.",
					)}
				</p>
				<ul>
					{members.map((member) => (
						<li
							key={member.email}
							className="flex min-h-16 items-center gap-4 border-line border-b py-2 text-sm"
						>
							<Icon name="account" />
							<span className="min-w-0 grow">
								<b className="block">{member.name ?? member.email}</b>
								<span className="block break-words text-muted">
									{member.name && `${member.email}, `}
									{say(
										member.role === "owner"
											? "Owner"
											: member.name
												? "Staff"
												: "Has not signed in yet",
									)}
								</span>
							</span>
							{member.role === "staff" && (
								<IconButton
									label={say("Remove {name}", {
										name: member.name ?? member.email,
									})}
									onClick={() => setLeaving(member)}
								>
									<Icon name="trash" />
								</IconButton>
							)}
						</li>
					))}
					{deleted.map((item) => (
						<DeletedRow key={item.id} item={item} />
					))}
				</ul>
				{onBasic && (
					<p className="rounded-xl bg-soft p-4 text-sm">
						{say("The Basic plan has one login. Move to Full to add staff.")}
					</p>
				)}
				{!onBasic && !isReadOnly && <AddMember />}
			</div>
			{leaving && (
				<RemoveMember member={leaving} onClose={() => setLeaving(null)} />
			)}
		</>
	);
}

function AddMember() {
	const { say } = useStore();
	const act = useAction();
	const [text, setText] = useState("");
	const email = text.trim().toLowerCase();
	const ready = gmail.test(email);

	return (
		<form
			className="flex flex-col gap-4"
			onSubmit={async (event) => {
				event.preventDefault();
				const saved = await act.run(
					{ type: "addMember", email },
					{ note: say("{name} can sign in now", { name: email }) },
				);
				if (saved) setText("");
			}}
		>
			<TextField
				label={say("Gmail address")}
				type="email"
				autoCapitalize="none"
				spellCheck={false}
				value={text}
				hint={say("They sign in with this Google account. No password needed.")}
				error={
					text && !ready
						? say("Enter a full address that ends in @gmail.com.")
						: undefined
				}
				onChange={setText}
			/>
			<Actions>
				<Button
					type="submit"
					variant="main"
					disabled={!ready}
					status={act.status}
					busyText={say("Adding…")}
					doneText={say("Added")}
				>
					{say("Add staff")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} note={act.note} />
		</form>
	);
}

type RemoveMemberProps = { member: Member; onClose: () => void };

function RemoveMember({ member, onClose }: RemoveMemberProps) {
	const { say } = useStore();
	const act = useAction();
	const { email, name = email } = member;
	return (
		<Sheet
			title={say("Remove {name}?", { name })}
			text={say(
				"They cannot open your register any more. Your data stays. This cannot be undone.",
			)}
			onClose={onClose}
		>
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					status={act.status}
					busyText={say("Removing…")}
					doneText={say("Removed")}
					onClick={async () => {
						const next = await act.run({ type: "removeMember", email });
						return next ? onClose : undefined;
					}}
				>
					{say("Remove")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
