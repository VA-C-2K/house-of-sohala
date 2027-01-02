import { type Lang, say } from "~/lib/i18n";

export function SampleTag({ lang }: { lang: Lang }) {
	return (
		<span className="ms-2 inline-block rounded-full bg-pill px-2 font-normal text-sm">
			{say(lang, "Sample")}
		</span>
	);
}
