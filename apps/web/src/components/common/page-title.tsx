import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { Icon } from "~/components/ui/icon";
import { type Lang, localePath, t } from "~/lib/i18n";

type PageTitleProps = {
	lang: Lang;
	title: string;
	backTo: string;
	children?: React.ReactNode;
};

export function PageTitle({ lang, title, backTo, children }: PageTitleProps) {
	const navigate = useNavigate();
	const heading = useRef<HTMLHeadingElement>(null);
	const [header, setHeader] = useState<Element | null>(null);
	const [isAway, setIsAway] = useState(false);

	useEffect(() => {
		if (!heading.current) return;
		setHeader(document.querySelector("#header-title"));
		const observer = new IntersectionObserver(
			([entry]) => setIsAway(!entry.isIntersecting),
			{ rootMargin: "-72px 0px 0px" },
		);
		observer.observe(heading.current);
		return () => observer.disconnect();
	}, []);

	function goBack() {
		const openedHere = window.history.state?.idx > 0;
		if (openedHere) navigate(-1);
		else navigate(localePath(lang, backTo), { viewTransition: true });
	}

	const backButton = (
		<button
			type="button"
			aria-label={t(lang).back}
			onClick={goBack}
			className="press grid size-12 shrink-0 cursor-pointer place-items-center rounded-full"
		>
			<Icon name="back" />
		</button>
	);

	return (
		<div className="flex min-w-0 grow items-center gap-2 px-1 py-2 lg:px-3">
			{backButton}
			<h1 ref={heading} className="min-w-0 flex-1 text-xl">
				{title}
			</h1>
			{header &&
				createPortal(
					<div
						data-away={isAway}
						className="absolute inset-0 -start-3 flex translate-y-6 items-center invisible opacity-0 transition-all duration-200 ease-out data-[away=true]:translate-y-0 data-[away=true]:opacity-100 data-[away=true]:visible"
					>
						{backButton}
						<span className="truncate font-display text-lg">{title}</span>
					</div>,
					header,
				)}
			{children}
		</div>
	);
}
