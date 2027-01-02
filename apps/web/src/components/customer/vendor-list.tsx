import { Link } from "react-router";
import { Photo } from "~/components/common/photo";
import { SampleTag } from "~/components/common/sample-tag";
import { LikeButton } from "~/components/customer/like-button";
import { Icon } from "~/components/ui/icon";
import type { Lender } from "~/lib/catalog";
import { categoriesOf, smallPhotos } from "~/lib/categories";
import { type Lang, localePath, say, t } from "~/lib/i18n";
import { shopPath } from "~/lib/paths";
import type { Person } from "~/lib/preferences";

type VendorListProps = {
	lenders: Lender[];
	lang: Lang;
	person: Person;
};

export function VendorList({ lenders, lang, person }: VendorListProps) {
	return (
		<ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
			{lenders.map((lender) => (
				<li key={lender.id} className="flex items-center border-line border-b">
					<Link
						to={localePath(lang, shopPath(lender))}
						viewTransition
						className="press flex min-w-0 grow items-center gap-4 py-4"
					>
						<Photo
							shape="thumb"
							src={
								lender.photos[0] ??
								lender.cover ??
								smallPhotos[person][categoriesOf(lender)[0]]
							}
							loading="lazy"
						/>
						<div className="min-w-0 grow">
							<p className="font-bold">
								{lender.name}
								{lender.isDemo && <SampleTag lang={lang} />}
							</p>
							<p className="text-muted text-sm">
								{[
									...categoriesOf(lender).map((name) => t(lang)[name]),
									say(lang, lender.area),
								].join(", ")}
							</p>
						</div>
						<Icon name="next" />
					</Link>
					<LikeButton kind="shops" id={lender.id} name={lender.name} />
				</li>
			))}
		</ul>
	);
}
