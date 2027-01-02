import { useRevalidator } from "react-router";
import { Button } from "~/components/ui/button";
import { type Lang, t } from "~/lib/i18n";

export function LoadFailed({ lang }: { lang: Lang }) {
	const revalidator = useRevalidator();
	const loading = revalidator.state === "loading";
	const text = t(lang);
	return (
		<div className="flex flex-col gap-4 py-6">
			<p>{text.storesFailed}</p>
			<div className="flex justify-end">
				<Button
					variant="main"
					pending={loading}
					onClick={() => revalidator.revalidate()}
				>
					{text.tryAgain}
				</Button>
			</div>
		</div>
	);
}
