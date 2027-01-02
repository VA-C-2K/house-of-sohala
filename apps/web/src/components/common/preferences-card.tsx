import { useLocation, useNavigate } from "react-router";
import { Choice } from "~/components/ui/choice";
import { Icon } from "~/components/ui/icon";
import {
	type Lang,
	languageNames,
	languages,
	localePath,
	plainPath,
	say,
	t,
} from "~/lib/i18n";
import { setLanguage } from "~/lib/language";
import { themes, usePreferences } from "~/lib/preferences";

type PreferencesCardProps = { lang: Lang; children?: React.ReactNode };

export function PreferencesCard({ lang, children }: PreferencesCardProps) {
	const { theme, change } = usePreferences();
	const navigate = useNavigate();
	const path = plainPath(useLocation().pathname);
	const text = t(lang);
	return (
		<section>
			<h2 className="text-lg">{say(lang, "Preferences")}</h2>
			<div>
				<Line icon="sun" name={text.appearance}>
					<Choice
						label={text.appearance}
						options={themes}
						names={text}
						value={theme}
						onChange={(value) => change({ theme: value })}
					/>
				</Line>
				<Line icon="globe" name={text.language}>
					<Choice
						label={text.language}
						options={languages}
						names={languageNames}
						value={lang}
						onChange={(value) => {
							setLanguage(value);
							navigate(localePath(value, path));
						}}
					/>
				</Line>
				{children}
			</div>
		</section>
	);
}

type LineProps = { icon: string; name: string; children: React.ReactNode };

function Line({ icon, name, children }: LineProps) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-line border-b py-4 last:border-0">
			<span className="flex items-center gap-4">
				<Icon name={icon} />
				{name}
			</span>
			<div className="ms-auto">{children}</div>
		</div>
	);
}
