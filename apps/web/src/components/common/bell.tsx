import { useNavigate } from "react-router";
import { Icon } from "~/components/ui/icon";
import { Popover, PopoverClose } from "~/components/ui/popover";
import { type Lang, localePath } from "~/lib/i18n";
import { longDate } from "~/store/dates";
import { useStore } from "~/store/store";
import { bookingTitle } from "./booking-facts";

export function useNotices() {
	const { state, say } = useStore();
	const questions = state.bookings
		.filter(({ question }) => question)
		.map((booking) => ({
			id: `${booking.ref}-${booking.question}`,
			icon: "cal",
			title: say(
				booking.question === "booked"
					? "Did you book with {shop}?"
					: "Did this booking really get cancelled?",
				{ shop: booking.lenderName },
			),
			text: bookingTitle(booking),
			to: "/bookings",
			isRead: undefined,
		}));
	const notices = state.notices.map((notice) => ({
		id: notice.id,
		icon: notice.icon,
		title: say(notice.title, notice.values),
		text: [
			notice.text &&
				(notice.raw ? notice.text : say(notice.text, notice.values)),
			notice.date && longDate(notice.date, say),
		]
			.filter(Boolean)
			.join(", "),
		to: notice.to,
		isRead: notice.isRead,
	}));
	return [...questions, ...notices].map((notice) => ({
		...notice,
		read: !!notice.isRead || state.readNotices.includes(notice.id),
	}));
}

type NoticesProps = { lang: Lang; trigger: React.ReactNode };

export function Notices({ lang, trigger }: NoticesProps) {
	const { say, change, send } = useStore();
	const navigate = useNavigate();
	const notices = useNotices();

	return (
		<Popover title={say("Notifications")} align="end" trigger={trigger}>
			{notices.length === 0 && (
				<p className="px-4 pb-4 text-muted">{say("Nothing new.")}</p>
			)}
			{notices.map((notice) => (
				<PopoverClose
					key={notice.id}
					onClick={() => {
						change((saved) => {
							if (!notice.read) saved.readNotices.push(notice.id);
						});
						const marking =
							notice.isRead === false ? send({ type: "readNotices" }) : null;
						if (notice.to.startsWith("/open/")) {
							Promise.resolve(marking).finally(() =>
								location.assign(`${notice.to}?lang=${lang}`),
							);
							return;
						}
						navigate(localePath(lang, notice.to));
					}}
					className="press flex w-full cursor-pointer items-start gap-4 rounded-lg px-4 py-2 text-start"
				>
					<Icon name={notice.icon} />
					<span className="min-w-0 grow">
						<b className="block text-sm">{notice.title}</b>
						<span className="block text-muted text-sm">{notice.text}</span>
					</span>
					{!notice.read && (
						<span className="mt-2 size-2 shrink-0 rounded-full bg-bar" />
					)}
				</PopoverClose>
			))}
		</Popover>
	);
}

export function Bell({ lang }: { lang: Lang }) {
	const { say } = useStore();
	const unread = useNotices().filter(({ read }) => !read).length;
	return (
		<Notices
			lang={lang}
			trigger={
				<button
					type="button"
					title={say("Notifications")}
					className="press relative grid size-12 cursor-pointer place-items-center rounded-full"
				>
					<span className="sr-only">
						{say("Notifications")}, {unread}
					</span>
					<Icon name="bell" />
					<Count value={unread} />
				</button>
			}
		/>
	);
}

function Count({ value }: { value: number }) {
	if (value === 0) return null;
	return (
		<span
			aria-hidden="true"
			className="absolute top-1 end-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-on-brand px-1 font-bold text-header text-[14px] leading-none"
		>
			{value}
		</span>
	);
}
