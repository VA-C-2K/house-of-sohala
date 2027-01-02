import { useState } from "react";
import { Link, Navigate } from "react-router";
import { Photo } from "~/components/common/photo";
import { RoleGate } from "~/components/common/role-gate";
import { ActSwitch } from "~/components/lender/act-switch";
import { DeletedRow } from "~/components/lender/deleted-row";
import {
	DeleteSheet,
	type ItemActions,
} from "~/components/lender/listing-buttons";
import { PlanNote } from "~/components/lender/plan-note";
import { Badge } from "~/components/ui/badge";
import { buttonVariants, IconButton } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { useAccess } from "~/hooks/use-access";
import { type Lang, localePath, rupees } from "~/lib/i18n";
import { hiddenMeta, workPage } from "~/lib/page";
import { useStore } from "~/store/store";
import type { Action } from "~/store/types";
import type { Route } from "./+types/listings";

export const loader = ({ params }: Route.LoaderArgs) => workPage(params.lang);
export const meta = () => hiddenMeta("Items");

export default function Page({ loaderData }: Route.ComponentProps) {
	return (
		<RoleGate allow="lender">
			<Listings lang={loaderData.lang} />
		</RoleGate>
	);
}

function Listings({ lang }: { lang: Lang }) {
	const { state, say } = useStore();
	const { canEditItems } = useAccess();
	const [query, setQuery] = useState("");
	const { lender } = state;
	if (!lender?.shop) {
		return <Navigate to={localePath(lang, "/lender")} replace />;
	}
	const { shop } = lender;
	const deleted = (lender.deleted ?? []).filter(
		({ kind }) => kind === "item" || kind === "package",
	);
	const wanted = query.trim().toLowerCase();
	const fits = ({ name, code = "" }: { name: string; code?: string }) =>
		`${name} ${code}`.toLowerCase().includes(wanted);
	const outfits = lender.listings.filter(fits);
	const packages = (shop.packages ?? []).filter(fits);

	return (
		<div className="flex flex-col gap-4 px-4 py-4 lg:px-6">
			<h1 className="sr-only">{say("Items")}</h1>
			<PlanNote lang={lang} />
			<div className="flex gap-2">
				<input
					type="search"
					aria-label={say("Search by name or code")}
					placeholder={say("Search by name or code")}
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					className="field"
				/>
				{canEditItems && (
					<Link
						to={localePath(lang, "/lender/add?what=item")}
						aria-label={say("Add")}
						className={buttonVariants({ variant: "main" })}
					>
						<Icon name="plus" />
					</Link>
				)}
			</div>
			<ul className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
				{outfits.map((listing) => {
					const { id, name, price, sizes, parts, photos, code } = listing;
					const { isPrivate, off, hasBookings } = listing;
					return (
						<Row
							key={id}
							photo={photos[0]}
							facts={[
								price > 0 && say("{price} per day", { price: rupees(price) }),
								sizes.length > 0
									? `${say("Sizes")} ${sizes.join(", ")}`
									: parts?.map((part) => say(part)).join(", "),
								code && say("Code {code}", { code }),
							]}
							photoCount={photos.length}
							editPath={localePath(lang, `/lender/listings/${id}`)}
							show={{ type: "showListing", id, shown: true }}
							item={{
								name,
								hasBookings,
								isPrivate,
								remove: { type: "deleteListing", id },
								hide: { type: "showListing", id, shown: false },
							}}
						>
							<ActSwitch
								label={`${name}, ${say("Available")}`}
								on={!off}
								disabled={!canEditItems}
								actionFor={(on) => ({ type: "toggleListing", id, off: !on })}
								noteFor={(on) =>
									say(on ? "Marked available" : "Marked all out")
								}
							>
								{say(off ? "All out" : "Available")}
							</ActSwitch>
						</Row>
					);
				})}
				{packages.map(({ name, price, details, included }) => (
					<Row
						key={name}
						photo={shop.photos?.[0]}
						facts={[
							price > 0 && say("{price} per event", { price: rupees(price) }),
							details ?? included?.map((part) => say(part)).join(", "),
						]}
						photoCount={shop.photos?.length ?? 0}
						editPath={localePath(
							lang,
							`/lender/listings/${encodeURIComponent(name)}`,
						)}
						show={{ type: "showPackage", name, shown: true }}
						item={{
							name,
							hasBookings: shop.bookedPackages.includes(name),
							isPrivate: shop.privatePackages.includes(name),
							remove: { type: "deletePackage", name },
							hide: { type: "showPackage", name, shown: false },
						}}
					/>
				))}
				{deleted.map((item) => (
					<DeletedRow key={item.id} item={item} />
				))}
			</ul>
			{outfits.length + packages.length === 0 && (
				<p className="py-4 text-muted">
					{say(query ? "Nothing found." : "No items yet. Add your first one.")}
				</p>
			)}
		</div>
	);
}

type RowProps = {
	item: ItemActions;
	photo?: string;
	facts: (string | false | undefined)[];
	photoCount: number;
	editPath: string;
	show: Action;
	children?: React.ReactNode;
};

function Row({
	item,
	photo,
	facts,
	photoCount,
	editPath,
	show,
	children,
}: RowProps) {
	const { say } = useStore();
	const { canEditItems } = useAccess();
	const [asking, setAsking] = useState(false);
	const { name, isPrivate, hide } = item;
	return (
		<li className="flex items-start gap-4 border-line border-b py-4 text-sm">
			<Photo shape="thumb" src={photo} />
			<div className="min-w-0 grow">
				<div className="flex items-start">
					<b className="min-w-0 grow text-base">{name}</b>
					{canEditItems && (
						<>
							<Link
								to={editPath}
								aria-label={say("Edit {name}", { name })}
								className="press -my-3 grid size-12 shrink-0 place-items-center"
							>
								<Icon name="edit" />
							</Link>
							<span className="-my-3 -me-3">
								<IconButton
									label={say("Delete {name}", { name })}
									onClick={() => setAsking(true)}
								>
									<Icon name="trash" />
								</IconButton>
							</span>
						</>
					)}
				</div>
				{facts.filter(Boolean).map((fact) => (
					<p key={String(fact)} className="text-muted">
						{fact}
					</p>
				))}
				{!isPrivate && photoCount < 3 && (
					<div className="mt-2">
						<Badge variant="warn">
							{say("{count} of 3 photos", { count: photoCount })}
						</Badge>
					</div>
				)}
				<div className="mt-2 flex flex-col">
					{children}
					<ActSwitch
						label={`${name}, ${say("Show to customers")}`}
						on={!isPrivate}
						disabled={!canEditItems}
						actionFor={(on) => (on ? show : hide)}
						noteFor={(on) =>
							say(on ? "Shown to customers" : "Hidden from customers")
						}
					>
						{say("Show to customers")}
					</ActSwitch>
				</div>
			</div>
			{asking && <DeleteSheet item={item} onClose={() => setAsking(false)} />}
		</li>
	);
}
