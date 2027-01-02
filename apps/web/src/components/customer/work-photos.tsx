import { useState } from "react";
import instagramLogo from "~/assets/instagram.svg";
import { Photo } from "~/components/common/photo";
import { Actions, buttonVariants } from "~/components/ui/button";
import { Sheet } from "~/components/ui/sheet";
import type { Lender } from "~/lib/catalog";
import { type Lang, say } from "~/lib/i18n";

function rowsOfThree(photos: string[]) {
	return photos.flatMap((_, index) =>
		index % 3 === 0 ? [photos.slice(index, index + 3)] : [],
	);
}

type WorkPhotosProps = { shop: Lender; photos: string[]; lang: Lang };

export function WorkPhotos({ shop, photos, lang }: WorkPhotosProps) {
	const [open, setOpen] = useState<string | null>(null);
	const { instagramPhotos = [] } = shop;
	const { instagram } = shop.profile;
	const uploaded = photos.filter((photo) => !instagramPhotos.includes(photo));

	const grid = (list: string[]) => (
		<ul className="flex flex-col gap-1">
			{rowsOfThree(list).map((row) => (
				<li key={row[0]}>
					<ul className="flex aspect-3/1 gap-1">
						{row.map((photo) => (
							<li
								key={photo}
								className="min-w-0 flex-1 transition-[flex-grow] duration-280 ease-out last:not-nth-3:max-w-1/3 hover:flex-[1.8]"
							>
								<button
									type="button"
									aria-label={say(lang, "Work photo {number}", {
										number: photos.indexOf(photo) + 1,
									})}
									onClick={() => setOpen(photo)}
									className="press block size-full cursor-pointer"
								>
									<Photo shape="fill" src={photo} className="rounded-sm" />
								</button>
							</li>
						))}
					</ul>
				</li>
			))}
		</ul>
	);
	const handle = (
		<p className="flex items-center gap-2 font-bold text-sm">
			<img src={instagramLogo} alt="Instagram" width={24} height={24} />
			{instagram}
		</p>
	);
	const instagramLink = (
		<Actions>
			<a
				href={`https://www.instagram.com/${instagram}`}
				target="_blank"
				rel="noreferrer"
				className={buttonVariants({ variant: "plain" })}
			>
				<img src={instagramLogo} alt="" width={24} height={24} />
				{say(lang, "View on Instagram")}
			</a>
		</Actions>
	);

	return (
		<div className="flex flex-col gap-2">
			{instagram && instagramPhotos.length > 0 && (
				<>
					{handle}
					{grid(instagramPhotos)}
					{instagramLink}
				</>
			)}
			{uploaded.length > 0 && grid(uploaded)}
			{open && (
				<Sheet title={shop.name} onClose={() => setOpen(null)}>
					<img
						src={open}
						alt=""
						className="max-h-[60svh] w-full rounded-lg bg-photo object-contain"
					/>
					{instagram && instagramPhotos.includes(open) && (
						<>
							{handle}
							{instagramLink}
						</>
					)}
				</Sheet>
			)}
		</div>
	);
}
