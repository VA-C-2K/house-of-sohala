import { basicLimits } from "@sohala/shared";
import { useStore } from "~/store/store";

export function useAccess() {
	const { lender } = useStore().state;
	const isOwner = lender?.role === "owner";
	const isReadOnly = !!lender?.isUnpaid && !lender.onBasic;
	const itemCount =
		(lender?.listings.length ?? 0) + (lender?.shop?.packages?.length ?? 0);
	const room = lender?.onBasic ? basicLimits.items - itemCount : Infinity;
	return {
		isOwner,
		isReadOnly,
		canEditItems: isOwner && !isReadOnly,
		room,
	};
}
