import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { Icon } from "~/components/ui/icon";
import { Popover, PopoverClose } from "~/components/ui/popover";
import { send } from "~/hooks/use-customer";
import { type Lang, localePath } from "~/lib/i18n";
import { useSay } from "~/store/store";

type Notice = {
	id: number;
	body: string;
	link: string | null;
	isRead: boolean;
};

type Found = { unread: number; notifications: Notice[] };

const places: Record<string, string> = { plan: "/lender/plan" };

function pathOf(link: string | null) {
	if (!link) return "/bookings";
	if (link.startsWith("/")) return link;
	return places[link] ?? "/bookings";
}

export function CustomerBell({ lang }: { lang: Lang }) {
	const say = useSay();
	const client = useQueryClient();
	const navigate = useNavigate();
	const { data } = useQuery({
		queryKey: ["notifications"],
		queryFn: async () => {
			const response = await fetch("/me/notifications");
			return response.ok ? response.json<Found>() : null;
		},
		staleTime: 30_000,
		refetchInterval: 60_000,
	});
	if (!data) return null;

	async function markRead() {
		if (!data || data.unread === 0) return;
		const response = await send("read", "POST", {});
		if (response.ok) {
			client.setQueryData(["notifications"], {
				unread: 0,
				notifications: data.notifications.map((item) => ({
					...item,
					isRead: true,
				})),
			});
		}
	}

	return (
		<Popover
			title={say("Notifications")}
			align="end"
			trigger={
				<button
					type="button"
					title={say("Notifications")}
					onClick={markRead}
					className="press relative grid size-12 cursor-pointer place-items-center rounded-full"
				>
					<span className="sr-only">
						{say("Notifications")}, {data.unread}
					</span>
					<Icon name="bell" />
					{data.unread > 0 && (
						<span
							aria-hidden="true"
							className="absolute top-1 end-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-on-brand px-1 font-bold text-header text-[14px] leading-none"
						>
							{data.unread}
						</span>
					)}
				</button>
			}
		>
			{data.notifications.length === 0 && (
				<p className="px-4 pb-4 text-muted">{say("Nothing new.")}</p>
			)}
			{data.notifications.map((item) => (
				<PopoverClose
					key={item.id}
					onClick={() => navigate(localePath(lang, pathOf(item.link)))}
					className="press flex w-full cursor-pointer items-start gap-4 rounded-lg px-4 py-2 text-start"
				>
					<span className="min-w-0 grow text-sm">{item.body}</span>
					{!item.isRead && (
						<span className="mt-2 size-2 shrink-0 rounded-full bg-bar" />
					)}
				</PopoverClose>
			))}
		</Popover>
	);
}
