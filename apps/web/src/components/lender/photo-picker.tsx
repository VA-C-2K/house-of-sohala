import { useState } from "react";
import { ActionStatus } from "~/components/ui/action-status";
import { Spinner } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { photoFrom, photoProblem, uploadSide } from "~/lib/photo";
import { useSay } from "~/store/store";

type PhotoPickerProps = {
	photos: string[];
	hint: string;
	limit?: number;
	onChange: (photos: string[]) => void;
};

export function PhotoPicker({
	photos,
	hint,
	limit,
	onChange,
}: PhotoPickerProps) {
	const say = useSay();
	const [adding, setAdding] = useState(false);
	const [error, setError] = useState("");
	const side = uploadSide;
	return (
		<div className="flex flex-col gap-2">
			<p className="font-bold text-sm">
				{say("Photos")}{" "}
				<span className="font-normal text-muted">
					{limit
						? say("({count} of {limit} added)", {
								count: photos.length,
								limit,
							})
						: say("({count} added, at least 3)", { count: photos.length })}
				</span>
			</p>
			<div className="flex flex-wrap gap-2">
				{photos.map((photo) => (
					<span key={photo} className="relative">
						<img
							src={photo}
							alt=""
							className="h-28 w-21 rounded-sm bg-photo object-cover"
						/>
						<button
							type="button"
							aria-label={say("Remove photo")}
							onClick={() => onChange(photos.filter((item) => item !== photo))}
							className="press absolute top-0 end-0 grid size-12 cursor-pointer place-items-start justify-items-end p-1"
						>
							<span className="grid size-7 place-items-center rounded-full bg-menu text-text">
								<span className="scale-75">
									<Icon name="close" />
								</span>
							</span>
						</button>
					</span>
				))}
				{(!limit || photos.length < limit) && (
					<label
						aria-busy={adding || undefined}
						className="press relative grid h-28 w-21 cursor-pointer place-items-center content-center gap-1 rounded-sm border border-edge border-dashed text-sm focus-within:outline-2 focus-within:outline-gold aria-busy:cursor-progress"
					>
						{adding ? <Spinner /> : <Icon name="upload" />}
						{say(adding ? "Adding…" : "Add")}
						<input
							type="file"
							accept="image/*"
							multiple
							aria-label={say("Add photos")}
							onChange={async (event) => {
								const files = [...(event.target.files ?? [])];
								setError("");
								setAdding(true);
								try {
									const added = await Promise.all(
										files.map((file) => photoFrom(file, side)),
									);
									onChange([...photos, ...added].slice(0, limit));
								} catch (problem) {
									setError(photoProblem(problem, say));
								} finally {
									setAdding(false);
								}
							}}
							className="absolute inset-0 cursor-pointer opacity-0"
						/>
					</label>
				)}
			</div>
			<p className="text-muted text-sm">{hint}</p>
			<ActionStatus error={error} />
		</div>
	);
}
