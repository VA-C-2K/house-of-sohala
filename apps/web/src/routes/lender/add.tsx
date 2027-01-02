import { basicLimits } from "@sohala/shared";
import { Link, Navigate, useSearchParams } from "react-router";
import { RoleGate } from "~/components/common/role-gate";
import { BookingForm } from "~/components/lender/booking-form";
import { OutfitForm } from "~/components/lender/outfit-form";
import { PackageForm } from "~/components/lender/package-form";
import { PlanNote } from "~/components/lender/plan-note";
import { Actions, buttonVariants } from "~/components/ui/button";
import { Choice } from "~/components/ui/choice";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Route } from "./+types/add";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Add");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Add lang={loaderData.lang} />
		</RoleGate>
	);
}

function Add({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const [search, setSearch] = useSearchParams();
	const { isReadOnly, canEditItems, room } = useAccess();
	const shop = state.lender?.shop;
	if (!shop) return <Navigate to={localePath(lang, "/lender")} replace />;
	const what =
		canEditItems && search.get("what") === "item" ? "item" : "booking";
	const ItemForm = isService(shop.category) ? PackageForm : OutfitForm;

	return (
		<div className="flex max-w-5xl flex-col gap-6 pt-4">
			<h1 className="sr-only">{say("Add")}</h1>
			<div className="flex flex-col items-start gap-4 px-4 lg:px-6">
				<PlanNote lang={lang} />
				{canEditItems && (
					<Choice
						label={say("What do you want to add?")}
						options={["booking", "item"]}
						names={{ booking: say("Booking"), item: say("Item") }}
						value={what}
						onChange={(next) => setSearch({ what: next }, { replace: true })}
					/>
				)}
			</div>
			{!isReadOnly && what === "booking" && (
				<BookingForm lang={lang} shop={shop} />
			)}
			{what === "item" && room > 0 && <ItemForm lang={lang} shop={shop} />}
			{what === "item" && room <= 0 && <NoRoom lang={lang} />}
		</div>
	);
}

function NoRoom({ lang }: { lang: Lang }) {
	const { say } = useStore();
	return (
		<div className="flex max-w-2xl flex-col gap-4 px-4 lg:px-6">
			<p>
				{say(
					"The Basic plan has room for {count} items. The items you have stay. Move to Full to add more.",
					{ count: basicLimits.items },
				)}
			</p>
			<Actions>
				<Link
					to={localePath(lang, "/lender/plan")}
					className={buttonVariants({ variant: "main" })}
				>
					{say("See plans")}
				</Link>
			</Actions>
		</div>
	);
}
