import { useNavigation } from "react-router";
import { type Lang, plainPath, say } from "~/lib/i18n";

const shapes = [
	{ pages: /^\/outfits\//, Shape: OutfitShape },
	{ pages: /^\/search|-on-rent$/, Shape: CardsShape },
	{ pages: /^\/$/, Shape: HomeShape },
	{ pages: /^\/categories/, Shape: TilesShape },
	{ pages: /./, Shape: RowsShape },
];

const block = "block animate-pulse rounded-sm bg-pill";
const many = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];

export function Loading({ lang }: { lang: Lang }) {
	const { state, location } = useNavigation();
	if (state !== "loading") return null;
	const path = plainPath(location.pathname);
	const shape = shapes.find(({ pages }) => pages.test(path));
	const Shape = shape?.Shape ?? RowsShape;
	return (
		<div
			role="status"
			onAnimationStart={(event) => {
				const { dataset } = document.documentElement;
				if (event.target !== event.currentTarget) return;
				if (dataset.move !== "curtain") dataset.move = "fade";
			}}
			className="absolute inset-0 z-6 animate-[appear_200ms_400ms_both] overflow-clip bg-page"
		>
			<span className="sr-only">{say(lang, "Loading")}</span>
			<Shape />
		</div>
	);
}

const lines = ["w-4/5", "w-2/5", "w-3/5", "w-1/2"];

function Lines({ count }: { count: number }) {
	return lines
		.slice(0, count)
		.map((width) => (
			<span key={width} className={`${block} mt-2 h-3 ${width}`} />
		));
}

function CardsShape() {
	return (
		<div className="px-4 lg:px-6">
			<span className={`${block} my-4 h-12 max-w-2xl rounded-xl`} />
			<span className={`${block} mb-4 h-12 w-3/4 max-w-sm rounded-full`} />
			<div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-4">
				{many.map((name) => (
					<div key={name} className="min-h-0">
						<span className={`${block} aspect-3/4`} />
						<Lines count={4} />
					</div>
				))}
			</div>
		</div>
	);
}

function OutfitShape() {
	return (
		<>
			<span className={`${block} mx-4 my-4 h-8 w-3/5 lg:mx-6`} />
			<div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:px-6">
				<span className="block h-[60svh] animate-pulse bg-pill lg:h-[calc(100svh-160px)] lg:rounded-sm" />
				<div className="px-4 lg:px-0">
					<span className={`${block} h-8 w-2/5`} />
					<span className={`${block} mt-4 h-12 w-4/5 rounded-full`} />
					<Lines count={4} />
				</div>
			</div>
		</>
	);
}

function HomeShape() {
	return (
		<>
			<span className="block h-96 animate-pulse bg-photo lg:h-72" />
			<div className="flex items-center gap-4 px-4 py-6 lg:px-6">
				<span className={`${block} h-10 w-22 rounded-full`} />
				<div className="grow">
					<Lines count={2} />
				</div>
			</div>
			<span className={`${block} mx-4 h-56 lg:mx-6`} />
		</>
	);
}

function TilesShape() {
	return (
		<div className="px-4 py-4 lg:px-6">
			<span className={`${block} h-12 w-32 rounded-full`} />
			<div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-3">
				{many.slice(0, 7).map((name) => (
					<span
						key={name}
						className={`${block} h-32 first:col-span-2 lg:h-44 lg:first:col-span-1`}
					/>
				))}
			</div>
		</div>
	);
}

function RowsShape() {
	return (
		<div className="px-4 py-4 lg:px-6">
			<span className={`${block} h-12 w-3/5 max-w-sm rounded-full`} />
			{many.slice(0, 7).map((name) => (
				<div
					key={name}
					className="flex max-w-2xl gap-4 border-line border-b py-4"
				>
					<span className={`${block} aspect-3/4 w-14 shrink-0`} />
					<div className="grow">
						<Lines count={2} />
					</div>
				</div>
			))}
		</div>
	);
}
