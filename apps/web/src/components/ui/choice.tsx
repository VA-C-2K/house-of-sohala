import type { Person } from "@sohala/shared";
import { useId } from "react";
import { tick } from "~/lib/haptic";
import { Icon } from "./icon";

export const personIcons: Record<Person, string> = {
	her: "lehenga",
	him: "shirt",
};

type ChoiceProps<Value extends string> = {
	label: string;
	options: readonly Value[];
	names: Record<Value, string>;
	icons?: Record<Value, string>;
	value: Value;
	onChange: (value: Value) => void;
};

export function Choice<Value extends string>({
	label,
	options,
	names,
	icons,
	value,
	onChange,
}: ChoiceProps<Value>) {
	const name = useId();
	return (
		<div
			role="radiogroup"
			aria-label={label}
			style={{ "--slot": options.indexOf(value) }}
			className="relative grid min-h-12 max-w-full shrink-0 auto-cols-fr grid-flow-col rounded-full bg-surface ring-1 ring-line [--slot-x:100%] rtl:[--slot-x:-100%]"
		>
			<span
				style={{ width: `${100 / options.length}%` }}
				className="slide-pill absolute inset-y-0 start-0 rounded-full bg-selected ring-1 ring-text"
			/>
			{options.map((option) => (
				<label
					key={option}
					title={icons && names[option]}
					className="press relative grid min-w-16 cursor-pointer place-items-center whitespace-nowrap rounded-full px-4 text-sm has-checked:font-bold has-focus-visible:outline-2 has-focus-visible:outline-gold has-focus-visible:outline-offset-2"
				>
					<input
						type="radio"
						name={name}
						value={option}
						checked={option === value}
						onChange={() => {
							tick();
							onChange(option);
						}}
						className="sr-only"
					/>
					{icons && <Icon name={icons[option]} />}
					<span className={icons && "sr-only"}>{names[option]}</span>
				</label>
			))}
		</div>
	);
}
