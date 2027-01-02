import { useState } from "react";
import { Link } from "react-router";
import { Actions, Button, buttonVariants } from "~/components/ui/button";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath } from "~/lib/i18n";
import { useStore } from "~/store/store";
import { ChangePlan } from "./change-plan";

export function PlanNote({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const { isReadOnly, isOwner } = useAccess();
	const [asking, setAsking] = useState(false);

	if (state.lender?.onBasic) {
		return (
			<p className="rounded-xl bg-soft p-4 text-sm">
				{say(
					"You are on the free Basic plan. Customers do not see your items.",
				)}
			</p>
		);
	}
	if (!isReadOnly) return null;
	if (!isOwner) {
		return (
			<p className="rounded-xl bg-bad p-4 text-bad-text text-sm">
				{say(
					"The register is read-only now. You can still finish the bookings you have. Ask the owner.",
				)}
			</p>
		);
	}
	return (
		<div className="flex flex-col gap-4 rounded-xl bg-bad p-4 text-bad-text">
			<div>
				<b>{say("Your bill is not paid")}</b>
				<p>
					{say(
						"Customers do not see you, and the register is read-only. You can still finish the bookings you have.",
					)}
				</p>
			</div>
			<Actions>
				<Button
					className="bg-transparent ring-current"
					onClick={() => setAsking(true)}
				>
					{say("Move to free Basic")}
				</Button>
				<Link
					to={localePath(lang, "/lender/plan")}
					className={buttonVariants({ variant: "main" })}
				>
					{say("Pay the bill")}
				</Link>
			</Actions>
			{asking && <ChangePlan to="basic" onClose={() => setAsking(false)} />}
		</div>
	);
}
