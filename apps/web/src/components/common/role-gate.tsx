import { Form, useLocation } from "react-router";
import { BusinessSwitcher } from "~/components/lender/business-switcher";
import { Actions, Button } from "~/components/ui/button";
import { submitAfterForgetting } from "~/lib/push";
import { useMaybeStore, useSay, useStore } from "~/store/store";
import type { Role, StoreState } from "~/store/types";
import { GoogleButton } from "./google-button";

type RoleGateProps = { allow: Role; children: React.ReactNode };

function canOpen(state: StoreState, allow: Role) {
	return allow === "admin" ? !!state.admin : !!state.lender;
}

export function RoleGate({ allow, children }: RoleGateProps) {
	const store = useMaybeStore();
	const say = useSay();
	const { pathname } = useLocation();
	if (store && canOpen(store.state, allow)) {
		const { state } = store;
		return state.lender?.status === "closed" ? <ClosedBusiness /> : children;
	}
	const admin = allow === "admin";
	if (store?.state.name) {
		return (
			<div className="flex max-w-xl flex-col gap-4 px-4 py-4">
				<p>
					{say(
						admin
							? "This Google account is not an admin."
							: "This Google account has no shop or service yet.",
					)}
				</p>
				<Form
					method="post"
					action="/auth/sign-out"
					reloadDocument
					onSubmit={submitAfterForgetting}
				>
					<input type="hidden" name="next" value={pathname} />
					<Actions>
						<Button type="submit">{say("Sign out")}</Button>
					</Actions>
				</Form>
			</div>
		);
	}
	return (
		<div className="flex max-w-xl flex-col gap-4 px-4 py-4">
			<h1 className="text-xl">
				{say(admin ? "Super admin sign in" : "Store and artist sign in")}
			</h1>
			<p className="text-muted">
				{say(
					admin
						? "For the owners of House of Sohala only."
						: "Sign in with your shop account to open this page.",
				)}
			</p>
			<div className="flex flex-col gap-4">
				<Actions>
					<GoogleButton />
				</Actions>
				<p className="text-muted text-sm">
					{say(
						admin
							? "Only approved admin emails can sign in. Keep 2-Step Verification on for your Google account."
							: "Google shares only your name, email and photo.",
					)}
				</p>
			</div>
		</div>
	);
}

function ClosedBusiness() {
	const { say, send } = useStore();
	return (
		<div className="flex max-w-xl flex-col gap-6 px-4 py-4 lg:px-6">
			<div className="flex flex-col gap-4">
				<h1 className="text-xl">{say("Staff cannot sign in now")}</h1>
				<p className="text-muted">
					{say(
						"The owner moved to the Basic plan, which has one login. Ask the owner.",
					)}
				</p>
			</div>
			<BusinessSwitcher />
			<Actions>
				<Button onClick={() => send({ type: "signOut" })}>
					{say("Sign out")}
				</Button>
			</Actions>
		</div>
	);
}
