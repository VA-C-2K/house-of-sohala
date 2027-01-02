import { Link } from "react-router";
import { type Lang, localePath } from "~/lib/i18n";

type PhotoTileProps = {
	lang: Lang;
	to: string;
	photo?: string;
	name: string;
	className?: string;
	photoClass?: string;
};

export function PhotoTile({
	lang,
	to,
	photo,
	name,
	className = "",
	photoClass = "h-28",
}: PhotoTileProps) {
	return (
		<Link
			to={localePath(lang, to)}
			viewTransition
			className={`press photo-fade relative block overflow-hidden rounded-lg ${className}`}
		>
			<img
				src={photo}
				alt=""
				width={640}
				height={308}
				draggable={false}
				className={`w-full object-cover ${photoClass}`}
			/>
			<span className="absolute inset-x-0 bottom-2 z-1 text-center font-display text-lg text-white mix-blend-difference">
				{name}
			</span>
		</Link>
	);
}
