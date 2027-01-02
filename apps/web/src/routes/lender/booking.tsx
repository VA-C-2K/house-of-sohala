import { Navigate } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { RoleGate } from "~/components/common/role-gate";
import { BookingForm } from "~/components/lender/booking-form";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { useStore } from "~/store/store";
import type { Route } from "./+types/booking";

export const loader = ({ params }: Route.LoaderArgs) => ({
	...workPage(params.lang),
	bookingRef: params.ref,
});
export const meta = () => hiddenMeta("Edit booking");

type EditBookingProps = { lang: Lang; bookingRef: string };

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<EditBooking {...loaderData} />
		</RoleGate>
	);
}

function EditBooking({ lang, bookingRef }: EditBookingProps) {
	const { state, say } = useStore();
	const { isReadOnly } = useAccess();
	const { shop, leads = [] } = state.lender ?? {};
	const lead = leads.find(({ ref }) => ref === bookingRef);
	if (!shop || !lead?.isActive || lead.channel !== "Shop" || isReadOnly) {
		return <Navigate to={localePath(lang, "/lender")} replace />;
	}
	return (
		<>
			<PageTitle
				lang={lang}
				title={say("Edit booking")}
				backTo="/lender/calendar"
			/>
			<BookingForm lang={lang} shop={shop} old={lead} />
		</>
	);
}
