import { maxCustomerDays } from "@sohala/shared";
import { useSearchParams } from "react-router";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function useEventDate() {
	const [params, setParams] = useSearchParams();
	const date = params.get("date") ?? "";
	const days = Math.trunc(Number(params.get("days")));
	const time = params.get("time") ?? "";
	const isDate = datePattern.test(date) && !Number.isNaN(Date.parse(date));

	function choose(changes: Record<string, string | number>) {
		setParams(
			(before) => {
				for (const [name, value] of Object.entries(changes)) {
					before.set(name, String(value));
				}
				return before;
			},
			{ replace: true, preventScrollReset: true },
		);
	}

	return {
		date: isDate ? date : "",
		days: Math.min(maxCustomerDays, Math.max(1, days || 1)),
		time: timePattern.test(time) ? time : "",
		size: params.get("size") ?? "",
		packageId: Number(params.get("package")) || 0,
		choose,
	};
}
