import { Icon } from "~/components/ui/icon";
import { useLikes } from "~/hooks/use-likes";
import { tick } from "~/lib/haptic";
import { cn } from "~/lib/utils";
import { useSay } from "~/store/store";
import type { Liked } from "~/store/types";

type LikeButtonProps = {
	kind: keyof Liked;
	id: number;
	name: string;
	onPhoto?: boolean;
};

export function LikeButton({ kind, id, name, onPhoto }: LikeButtonProps) {
	const say = useSay();
	const likes = useLikes();
	const isShop = kind === "shops";
	const isLiked = (isShop ? likes.businesses : likes.listings).includes(id);

	return (
		<LikeView
			isLiked={isLiked}
			name={name}
			say={say}
			onPhoto={onPhoto}
			onToggle={() => likes.toggle(isShop ? "business" : "listing", id)}
		/>
	);
}

type LikeViewProps = {
	isLiked: boolean;
	name: string;
	say: ReturnType<typeof useSay>;
	onPhoto?: boolean;
	onToggle: () => void;
};

function LikeView({ isLiked, name, say, onPhoto, onToggle }: LikeViewProps) {
	const label = say(isLiked ? "Remove like from {name}" : "Like {name}", {
		name,
	});

	function toggle() {
		tick();
		onToggle();
	}

	return (
		<button
			type="button"
			aria-pressed={isLiked}
			aria-label={label}
			title={label}
			onClick={toggle}
			className="press grid size-12 shrink-0 cursor-pointer place-items-center rounded-full"
		>
			<span
				className={cn(
					"grid size-9 place-items-center rounded-full",
					onPhoto && "bg-page/80",
					isLiked && "text-bad-text [&_svg]:fill-current",
				)}
			>
				<Icon name="heart" />
			</span>
		</button>
	);
}
