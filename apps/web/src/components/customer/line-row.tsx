import { Photo } from "~/components/common/photo";
import { rupees } from "~/lib/i18n";
import { isService } from "~/store/rules";
import { useStore } from "~/store/store";
import type { CartLine } from "~/store/types";

type LineRowProps = {
	line: CartLine;
	action?: React.ReactNode;
	children?: React.ReactNode;
};

export function LineRow({ line, action, children }: LineRowProps) {
	const { say } = useStore();
	const price = rupees(line.price);
	return (
		<>
			<Photo shape="thumb" src={line.photo} />
			<div className="min-w-0 grow">
				<div className="flex items-start gap-2">
					<p className="min-w-0 grow font-bold text-sm">{line.name}</p>
					{action}
				</div>
				<p className="text-muted text-sm">
					{isService(line.category)
						? say("From {price}", { price })
						: say("{price} per day", { price })}
					, {line.lenderName}
				</p>
				{children}
			</div>
		</>
	);
}
