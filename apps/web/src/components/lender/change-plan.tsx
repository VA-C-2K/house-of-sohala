import { basicLimits, type LenderPlan } from "@sohala/shared";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button } from "~/components/ui/button";
import { Sheet } from "~/components/ui/sheet";
import { useAction } from "~/hooks/use-action";
import { rupees } from "~/lib/i18n";
import { longDate } from "~/store/dates";
import { useStore } from "~/store/store";

type ChangePlanProps = { to: LenderPlan; onClose: () => void };

export function ChangePlan({ to, onClose }: ChangePlanProps) {
	const { state, say } = useStore();
	const act = useAction();
	const { lender } = state;
	if (!lender?.plan) return null;
	const { month, changeStartsOn } = lender.plan;
	const date = longDate(changeStartsOn, say);
	const startsNow = to === "basic" && lender.isUnpaid;
	const texts = {
		basic: startsNow
			? say(
					"Your register works again at once. Customers do not see you on Basic. The old bill stays due.",
				)
			: say(
					"From {date} customers do not see you, staff cannot sign in, and there is room for {count} items. Your register and data stay.",
					{ date, count: basicLimits.items },
				),
		full: say("From {date} customers see you again, for {price} a month.", {
			date,
			price: rupees(month),
		}),
	};

	return (
		<Sheet
			title={say(
				to === "basic"
					? "Move to the free Basic plan?"
					: "Move to the Full plan?",
			)}
			text={texts[to]}
			onClose={onClose}
		>
			{to === "full" && lender.isUnpaid && (
				<p className="rounded-xl bg-warn p-4 text-sm text-warn-text">
					{say("Pay the old bill before then, or customers will not see you.")}
				</p>
			)}
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					onClick={async () => {
						const next = await act.run({ type: "changePlan", plan: to });
						return next ? onClose : undefined;
					}}
				>
					{say(to === "basic" ? "Move to Basic" : "Move to Full")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
