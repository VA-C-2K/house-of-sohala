import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Spinner } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { langOf, localePath } from "~/lib/i18n";
import { useStore } from "~/store/store";

export function BusinessSwitcher() {
	const { state, say, send } = useStore();
	const [opening, setOpening] = useState<number>();
	const navigate = useNavigate();
	const lang = langOf(useLocation().pathname);
	const businesses = state.lender?.businesses ?? [];
	if (businesses.length < 2) return null;

	async function open(id: number) {
		setOpening(id);
		const result = await send({ type: "switchBusiness", id });
		setOpening(undefined);
		if (!result) return;
		navigate(localePath(lang, "/lender"), { viewTransition: true });
	}

	return (
		<section>
			<h2 className="font-bold text-sm">{say("Your businesses")}</h2>
			<ul>
				{businesses.map(({ id, name, role, isCurrent }) => (
					<li key={id} className="border-line border-b">
						<button
							type="button"
							aria-current={isCurrent || undefined}
							aria-busy={opening === id || undefined}
							onClick={() => open(id)}
							className="press flex min-h-14 w-full cursor-pointer items-center gap-4 py-2 text-start text-sm"
						>
							<Icon name="store" />
							<span className="grow">
								<b className="block">{name}</b>
								<span className="text-muted">
									{say(role === "owner" ? "Owner" : "Staff")}
								</span>
							</span>
							{isCurrent ? (
								<span className="flex items-center gap-2 text-good-text">
									<Icon name="check" />
									{say("Open now")}
								</span>
							) : opening === id ? (
								<span className="flex items-center gap-2">
									<Spinner />
									{say("Opening…")}
								</span>
							) : (
								<span className="drawn-line">{say("Switch")}</span>
							)}
						</button>
					</li>
				))}
			</ul>
		</section>
	);
}
