import { useState } from "react";
import { Icon } from "~/components/ui/icon";

const shapes = {
	thumb: "aspect-3/4 w-14 shrink-0 rounded-sm",
	card: "aspect-3/4 w-full rounded-sm",
	square: "aspect-square w-full rounded-sm",
	cover: "aspect-2/1 max-h-60 w-full rounded-lg",
	mini: "aspect-3/4 w-8 shrink-0 rounded-sm",
	fill: "size-full min-h-0",
	stage:
		"h-[60svh] w-full shrink-0 snap-start object-top lg:h-[calc(100svh-160px)] lg:rounded-sm",
};

type PhotoProps = React.ComponentProps<"img"> & { shape: keyof typeof shapes };

export function Photo({
	shape,
	src,
	alt = "",
	className = "",
	...props
}: PhotoProps) {
	const [broken, setBroken] = useState<string>();
	const look = `bg-photo ${shapes[shape]} ${className}`;

	if (!src || src === broken) {
		return (
			<span
				{...(alt ? { role: "img", "aria-label": alt } : {})}
				className={`grid place-items-center text-muted ${look}`}
			>
				<Icon name="image" />
			</span>
		);
	}
	return (
		<img
			draggable={false}
			{...props}
			ref={(image) => {
				if (image?.complete && image.naturalWidth === 0) setBroken(src);
			}}
			src={src}
			alt={alt}
			onError={() => setBroken(src)}
			className={`object-cover ${look}`}
		/>
	);
}
