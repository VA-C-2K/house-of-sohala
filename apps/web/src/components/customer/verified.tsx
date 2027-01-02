import { Icon } from "~/components/ui/icon";
import { type Lang, t } from "~/lib/i18n";

export function Verified({ lang }: { lang: Lang }) {
	return (
		<p className="flex items-center gap-2 font-bold text-gold text-sm">
			<Icon name="shield" />
			{t(lang).verified}
		</p>
	);
}
