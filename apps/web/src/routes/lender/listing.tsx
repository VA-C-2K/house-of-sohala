import { Navigate } from "react-router";
import { PageTitle } from "~/components/common/page-title";
import { RoleGate } from "~/components/common/role-gate";
import { OutfitForm } from "~/components/lender/outfit-form";
import { PackageForm } from "~/components/lender/package-form";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { Route } from "./+types/listing";

export const loader = ({ params }: Route.LoaderArgs) => ({
	...workPage(params.lang),
	id: params.id,
});
export const meta = () => hiddenMeta("Edit item");

type PageProps = { lang: Lang; id: string };

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<ListingPage {...loaderData} />
		</RoleGate>
	);
}

function ListingPage({ lang, id }: PageProps) {
	const { state, say } = useStore();
	const { canEditItems } = useAccess();
	const { lender } = state;
	if (!lender?.shop) {
		return <Navigate to={localePath(lang, "/lender")} replace />;
	}
	const { shop, listings } = lender;
	const listing = listings.find((item) => String(item.id) === id);
	const pack = shop.packages?.find(({ name }) => name === id);
	if ((!listing && !pack) || !canEditItems) {
		return <Navigate to={localePath(lang, "/lender/listings")} replace />;
	}

	return (
		<div className="max-w-5xl">
			<PageTitle
				lang={lang}
				title={say("Edit item")}
				backTo="/lender/listings"
			/>
			{isService(shop.category) ? (
				<PackageForm lang={lang} shop={shop} old={pack} />
			) : (
				<OutfitForm lang={lang} shop={shop} old={listing} />
			)}
		</div>
	);
}
