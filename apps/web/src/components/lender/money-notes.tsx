import {
	type PaymentKind,
	type PaymentMethod,
	paymentKinds,
	paymentMethods,
} from "@sohala/shared";
import { useState } from "react";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button, IconButton } from "~/components/ui/button";
import { Chips, TextField } from "~/components/ui/form";
import { Icon } from "~/components/ui/icon";
import { Sheet } from "~/components/ui/sheet";
import { useAccess } from "~/hooks/use-access";
import { useAction } from "~/hooks/use-action";
import { rupees } from "~/lib/i18n";
import { methodNames, paymentNames } from "~/lib/lister-options";
import { dateOf, shortDate } from "~/store/dates";
import { moneyOf } from "~/store/register";
import { useStore } from "~/store/store";
import type { Lead } from "~/store/types";
import { DeletedRow } from "./deleted-row";

type MoneyNotesProps = { lead: Lead; onAdd: () => void };

export function MoneyNotes({ lead, onAdd }: MoneyNotesProps) {
	const { state, say } = useStore();
	const act = useAction();
	const { isOwner } = useAccess();
	const deleted = (state.lender?.deleted ?? []).filter(
		({ ref }) => ref === lead.ref,
	);
	const { received, balance, depositHeld } = moneyOf(lead);
	return (
		<section className="border-line border-t pt-4 text-sm">
			<h3 className="font-bold">{say("Money")}</h3>
			<ul>
				{lead.payments.map((payment) => {
					const { id, kind, amount, method, date, addedBy } = payment;
					const name = say(paymentNames[kind]);
					return (
						<li key={id} className="flex min-h-12 items-center gap-2">
							<span className="grow">
								{name}
								<span className="block text-muted">
									{shortDate(date, say)}, {say(methodNames[method])}, {addedBy}
								</span>
							</span>
							<b>{rupees(amount)}</b>
							{isOwner && (
								<IconButton
									label={say("Remove {name}", {
										name: `${name} ${rupees(amount)}`,
									})}
									className="-me-3"
									onClick={() =>
										act.run({ type: "removePayment", ref: lead.ref, id })
									}
								>
									<Icon name="trash" />
								</IconButton>
							)}
						</li>
					);
				})}
				{deleted.map((item) => (
					<DeletedRow key={item.id} item={item} />
				))}
			</ul>
			<ActionStatus error={act.error} />
			<dl className="facts mt-2">
				<dt>{say("Received")}</dt>
				<dd>{rupees(received)}</dd>
				<dt>{say("Balance")}</dt>
				<dd className="font-bold">{rupees(balance)}</dd>
				{depositHeld > 0 && (
					<>
						<dt>{say("Deposit with you")}</dt>
						<dd>{rupees(depositHeld)}</dd>
					</>
				)}
			</dl>
			<div className="mt-2">
				<Actions>
					<Button onClick={onAdd}>
						<Icon name="plus" />
						{say("Add payment")}
					</Button>
				</Actions>
			</div>
		</section>
	);
}

type AddPaymentProps = { lead: Lead; onClose: () => void };

export function AddPayment({ lead, onClose }: AddPaymentProps) {
	const { state, say } = useStore();
	const act = useAction();
	const today = dateOf(state.now);
	const { balance, depositHeld } = moneyOf(lead);
	const usual: Record<PaymentKind, number> = {
		advance: 0,
		rent: balance,
		deposit: lead.deposit,
		deposit_returned: depositHeld,
	};
	const textFor = (kind: PaymentKind) =>
		usual[kind] > 0 ? String(usual[kind]) : "";
	const [kind, setKind] = useState<PaymentKind>("rent");
	const [amount, setAmount] = useState(textFor("rent"));
	const [method, setMethod] = useState<PaymentMethod>("cash");
	const [date, setDate] = useState(today);
	const value = Number(amount.replace(/\D/g, ""));
	const kinds = paymentKinds.filter(
		(name) => name !== "deposit_returned" || depositHeld > 0,
	);
	const tooMuch = kind === "deposit_returned" && value > depositHeld;

	async function save() {
		const saved = await act.run(
			{
				type: "addPayment",
				ref: lead.ref,
				payment: { kind, amount: value, method, date },
			},
			{ toast: true, note: say("Payment added") },
		);
		if (saved) return onClose;
	}

	return (
		<Sheet
			title={say("Add payment")}
			text={`${lead.customer}, ${lead.ref}`}
			onClose={onClose}
		>
			<Chips
				label={say("What is it for?")}
				single
				options={kinds.map((name) => ({
					value: name,
					text: say(paymentNames[name]),
				}))}
				chosen={[kind]}
				onChange={([next]) => {
					const chosen = next as PaymentKind;
					setKind(chosen);
					setAmount(textFor(chosen));
				}}
			/>
			<TextField
				label={say("Amount (₹)")}
				inputMode="numeric"
				value={amount}
				hint={
					tooMuch
						? say("You have {price} as deposit.", {
								price: rupees(depositHeld),
							})
						: undefined
				}
				onChange={setAmount}
			/>
			<Chips
				label={say("Paid by")}
				single
				options={paymentMethods.map((name) => ({
					value: name,
					text: say(methodNames[name]),
				}))}
				chosen={[method]}
				onChange={([next]) => setMethod(next as PaymentMethod)}
			/>
			<TextField
				label={say("Date")}
				type="date"
				max={today}
				value={date}
				onChange={setDate}
			/>
			<p className="text-muted text-sm">
				{say("This is only a note. No money moves through the app.")}
			</p>
			<Actions>
				<Button onClick={onClose}>{say("Cancel")}</Button>
				<Button
					variant="main"
					disabled={value === 0 || !date || date > today || tooMuch}
					onClick={save}
				>
					{say("Save payment")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</Sheet>
	);
}
