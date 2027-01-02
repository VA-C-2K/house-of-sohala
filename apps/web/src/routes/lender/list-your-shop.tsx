import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { GoogleButton } from "~/components/common/google-button";
import { PageTitle } from "~/components/common/page-title";
import {
	emptyShop,
	isPhone,
	ShopFields,
} from "~/components/lender/shop-fields";
import { ActionStatus } from "~/components/ui/action-status";
import { Actions, Button } from "~/components/ui/button";
import { Check } from "~/components/ui/form";
import { useAction } from "~/hooks/use-action";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { useMaybeStore, useSay, useStore } from "~/store/store";
import type { Route } from "./+types/list-your-shop";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("List your shop or service");

export default function ListYourShop({ loaderData }: Route.ComponentProps) {
	const { lang } = loaderData;
	const say = useSay();
	if (useMaybeStore()) return <ShopSignUp lang={lang} />;
	return (
		<div className="max-w-2xl">
			<PageTitle
				lang={lang}
				title={say("List your shop or service")}
				backTo="/account"
			/>
			<div className="flex flex-col gap-4 px-4 lg:px-6">
				<p className="text-muted">
					{say("Sign in with Google first. Then add your shop details.")}
				</p>
				<Actions>
					<GoogleButton />
				</Actions>
			</div>
		</div>
	);
}

function ShopSignUp({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	if (state.lender) {
		return <Navigate to={localePath(lang, "/lender")} replace />;
	}
	const isLender = !!state.name;
	return (
		<div className="max-w-2xl">
			<PageTitle
				lang={lang}
				title={say("List your shop or service")}
				backTo="/account"
			/>
			{isLender ? (
				<RegisterForm lang={lang} />
			) : (
				<div className="flex flex-col gap-4 px-4 lg:px-6">
					<p className="text-muted">
						{say("Sign in with Google first. Then add your shop details.")}
					</p>
					<Actions>
						<GoogleButton />
					</Actions>
				</div>
			)}
		</div>
	);
}

const promises = [
	"I own the photos I will upload.",
	"My shop name, phone and address can be shown publicly.",
	"I agree to the terms.",
];

function RegisterForm({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const act = useAction();
	const navigate = useNavigate();
	const [shop, setShop] = useState(emptyShop);
	const [agreed, setAgreed] = useState<string[]>([]);
	const ready =
		shop.name.trim() &&
		isPhone(shop.phone) &&
		(!shop.whatsapp || isPhone(shop.whatsapp)) &&
		shop.area.trim() &&
		agreed.length === promises.length;

	async function register() {
		await act.runThen({ type: "register", shop }, () =>
			navigate(localePath(lang, "/lender"), { viewTransition: true }),
		);
	}

	return (
		<form
			className="flex flex-col gap-6 px-4 pb-6 lg:px-6"
			onSubmit={(event) => {
				event.preventDefault();
				register();
			}}
		>
			<div>
				<b>{state.name}</b>
				<p className="text-muted text-sm">{say("Signed in with Google")}</p>
			</div>
			<ShopFields shop={shop} isNew onChange={setShop} />
			<div>
				{promises.map((text) => (
					<Check
						key={text}
						label={say(text)}
						checked={agreed.includes(text)}
						onChange={(on) =>
							setAgreed(
								on ? [...agreed, text] : agreed.filter((item) => item !== text),
							)
						}
					/>
				))}
				<Check
					label={say("You may show my public Instagram posts.")}
					checked={shop.showInstagram}
					onChange={(showInstagram) => setShop({ ...shop, showInstagram })}
				/>
			</div>
			{!ready && (
				<p className="text-muted text-sm">
					{say("Fill name, phone and area, and tick the needed boxes.")}
				</p>
			)}
			<Actions>
				<Button onClick={() => navigate(localePath(lang, "/account"))}>
					{say("Cancel")}
				</Button>
				<Button
					type="submit"
					variant="main"
					disabled={!ready}
					status={act.status}
					busyText={say("Sending…")}
					doneText={say("Sent")}
				>
					{say("Send for approval")}
				</Button>
			</Actions>
			<ActionStatus error={act.error} />
		</form>
	);
}
