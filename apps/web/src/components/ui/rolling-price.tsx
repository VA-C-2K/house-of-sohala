import { rupees } from "~/lib/i18n";

export function RollingPrice({ amount }: { amount: number }) {
	const text = rupees(amount);
	return (
		<span className="inline-flex tabular-nums">
			<span className="sr-only">{text}</span>
			{[...text].map((letter, index) => {
				const place = text.length - index;
				return /\d/.test(letter) ? (
					<span
						key={place}
						aria-hidden="true"
						style={{ "--digit": letter }}
						className="rolling-digit"
					/>
				) : (
					<span key={place} aria-hidden="true">
						{letter}
					</span>
				);
			})}
		</span>
	);
}

type PriceLineProps = { text: string; amount: number };

export function PriceLine({ text, amount }: PriceLineProps) {
	const [before, after] = text.split("{price}");
	return (
		<p className="font-bold">
			{before}
			<RollingPrice amount={amount} />
			{after}
		</p>
	);
}
