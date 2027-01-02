export function BottomBar({ children }: { children: React.ReactNode }) {
	return (
		<div className="fixed inset-x-4 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+72px+var(--below,0px))] z-5 flex flex-col gap-2 rounded-3xl bg-menu p-2 shadow-soft ring-1 ring-line lg:end-6 lg:bottom-[calc(1.5rem+var(--below,0px))] lg:start-auto lg:w-100">
			{children}
		</div>
	);
}
