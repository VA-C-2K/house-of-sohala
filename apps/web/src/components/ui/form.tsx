import { useId, useState } from "react";
import { tick } from "~/lib/haptic";
import { IconButton } from "./button";
import { Icon } from "./icon";

type FieldProps = {
	label: string;
	hint?: string;
	error?: string;
	icon?: string;
	children: (field: FieldIds) => React.ReactNode;
};

type FieldIds = {
	id: string;
	"aria-describedby"?: string;
	"aria-invalid"?: true;
};

export function Field({ label, hint, error, icon, children }: FieldProps) {
	const id = useId();
	const help = `${id}-help`;
	return (
		<div className="flex min-w-0 flex-col gap-2">
			<label htmlFor={id} className="flex items-center gap-2 font-bold text-sm">
				{icon && <img src={icon} alt="" width={24} height={24} />}
				{label}
			</label>
			{children({
				id,
				"aria-describedby": hint || error ? help : undefined,
				"aria-invalid": error ? true : undefined,
			})}
			{error ? (
				<p
					id={help}
					role="alert"
					className="flex items-center gap-2 text-bad-text text-sm"
				>
					<Icon name="alert" />
					{error}
				</p>
			) : (
				hint && (
					<p id={help} className="text-muted text-sm">
						{hint}
					</p>
				)
			)}
		</div>
	);
}

type TextFieldProps = Omit<React.ComponentProps<"input">, "onChange"> & {
	label: string;
	hint?: string;
	error?: string;
	icon?: string;
	onChange: (value: string) => void;
};

export function TextField({
	label,
	hint,
	error,
	icon,
	onChange,
	...props
}: TextFieldProps) {
	const [left, setLeft] = useState(false);
	return (
		<Field
			label={label}
			hint={hint}
			error={left ? error : undefined}
			icon={icon}
		>
			{(field) => (
				<input
					autoComplete="off"
					{...props}
					{...field}
					onBlur={() => setLeft(true)}
					onChange={(event) => onChange(event.target.value)}
					className="field"
				/>
			)}
		</Field>
	);
}

type SelectFieldProps = {
	label: string;
	value: string;
	options: { value: string; text: string; disabled?: boolean }[];
	onChange: (value: string) => void;
};

export function SelectField({
	label,
	value,
	options,
	onChange,
}: SelectFieldProps) {
	return (
		<Field label={label}>
			{(field) => (
				<select
					{...field}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					className="field"
				>
					{options.map((option) => (
						<option
							key={option.value}
							value={option.value}
							disabled={option.disabled}
						>
							{option.text}
						</option>
					))}
				</select>
			)}
		</Field>
	);
}

type NoteFieldProps = {
	label: string;
	value: string;
	hint?: string;
	limit?: number;
	onChange: (value: string) => void;
};

export function NoteField({
	label,
	value,
	hint,
	limit,
	onChange,
}: NoteFieldProps) {
	return (
		<Field label={label} hint={limit ? `${value.length}/${limit}` : hint}>
			{(field) => (
				<textarea
					{...field}
					rows={3}
					value={value}
					maxLength={limit}
					onChange={(event) => onChange(event.target.value)}
					className="field py-3"
				/>
			)}
		</Field>
	);
}

type CheckProps = {
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
};

export function Check({ label, checked, onChange }: CheckProps) {
	return (
		<label className="flex min-h-12 cursor-pointer items-center gap-2 text-sm">
			<input
				type="checkbox"
				checked={checked}
				onChange={(event) => onChange(event.target.checked)}
				className="size-5 shrink-0 accent-button"
			/>
			{label}
		</label>
	);
}

type ChipsProps = {
	label: string;
	options: { value: string; text: string; out?: boolean }[];
	chosen: string[];
	single?: boolean;
	onChange: (chosen: string[]) => void;
};

export function Chips({
	label,
	options,
	chosen,
	single,
	onChange,
}: ChipsProps) {
	function press(value: string) {
		tick();
		if (single) onChange([value]);
		else if (chosen.includes(value)) {
			onChange(chosen.filter((item) => item !== value));
		} else onChange([...chosen, value]);
	}

	return (
		<fieldset className="flex min-w-0 flex-col gap-2">
			<legend className="mb-2 font-bold text-sm">{label}</legend>
			<div className="flex flex-wrap gap-2">
				{options.map((option) => (
					<button
						key={option.value}
						type="button"
						aria-pressed={chosen.includes(option.value)}
						onClick={() => press(option.value)}
						className={`press min-h-12 min-w-12 cursor-pointer rounded-full bg-surface px-4 text-sm ring-1 ring-line aria-pressed:bg-selected aria-pressed:font-bold aria-pressed:ring-text ${option.out ? "text-muted line-through" : ""}`}
					>
						{option.text}
					</button>
				))}
			</div>
		</fieldset>
	);
}

type StepperProps = {
	value: number;
	text: string;
	min: number;
	max: number;
	lessLabel: string;
	moreLabel: string;
	onChange: (value: number) => void;
};

export function Stepper({
	value,
	text,
	min,
	max,
	lessLabel,
	moreLabel,
	onChange,
}: StepperProps) {
	return (
		<span className="inline-flex shrink-0 items-center rounded-xl bg-surface ring-1 ring-line">
			<IconButton
				label={lessLabel}
				disabled={value <= min}
				onClick={() => {
					tick();
					onChange(value - 1);
				}}
			>
				<Icon name="minus" />
			</IconButton>
			<b role="status" className="min-w-8 text-center text-sm">
				{text}
			</b>
			<IconButton
				label={moreLabel}
				disabled={value >= max}
				onClick={() => {
					tick();
					onChange(value + 1);
				}}
			>
				<Icon name="plus" />
			</IconButton>
		</span>
	);
}
