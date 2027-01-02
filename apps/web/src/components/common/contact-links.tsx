import whatsappLogo from "~/assets/whatsapp.svg";
import { Icon } from "~/components/ui/icon";
import { useStore } from "~/store/store";

type ContactLinksProps = {
	phone?: string;
	whatsapp?: string;
	bookingRef: string;
};

const boxed =
	"press grid size-12 shrink-0 place-items-center rounded-xl bg-surface ring-1 ring-line";

function withCountry(number?: string) {
	const digits = (number ?? "").replace(/\D/g, "");
	return digits.length === 10 ? `91${digits}` : digits;
}

export function ContactLinks({
	phone,
	whatsapp,
	bookingRef,
}: ContactLinksProps) {
	const { say } = useStore();
	const call = withCountry(phone);
	const chat = withCountry(whatsapp || phone);
	const text = say("Hi, this is about booking {ref} on House of Sohala.", {
		ref: bookingRef,
	});
	return (
		<>
			{call && (
				<a
					href={`tel:+${call}`}
					aria-label={say("Call")}
					title={say("Call")}
					className={boxed}
				>
					<Icon name="phone" />
				</a>
			)}
			{chat && (
				<a
					href={`https://wa.me/${chat}?text=${encodeURIComponent(text)}`}
					target="_blank"
					rel="noopener noreferrer"
					aria-label="WhatsApp"
					title="WhatsApp"
					className={boxed}
				>
					<img src={whatsappLogo} alt="" width={24} height={24} />
				</a>
			)}
		</>
	);
}
