import { type PointerEvent, useRef } from "react";
import { useNavigate } from "react-router";

type Swipe = { x: number; y: number; time: number; moving: boolean };

export function useSwipe(previous: string | null, next: string | null) {
	const navigate = useNavigate();
	const swipe = useRef<Swipe | null>(null);

	function follow(page: HTMLElement, distance: number) {
		const open = distance < 0 ? next : previous;
		page.style.transform = `translateX(${open ? distance : distance / 4}px)`;
	}

	function onPointerDown(event: PointerEvent<HTMLElement>) {
		const target = event.target as HTMLElement;
		if (event.button !== 0 || target.closest("[data-no-swipe], input")) return;
		event.currentTarget.style.transition = "none";
		swipe.current = {
			x: event.clientX,
			y: event.clientY,
			time: event.timeStamp,
			moving: false,
		};
	}

	function onPointerMove(event: PointerEvent<HTMLElement>) {
		const start = swipe.current;
		if (!start) return;
		const distance = event.clientX - start.x;
		if (!start.moving) {
			const sideways = Math.abs(distance);
			const upDown = Math.abs(event.clientY - start.y);
			if (upDown > 10 && upDown > sideways) swipe.current = null;
			if (sideways <= 10 || sideways <= upDown) return;
			start.moving = true;
			const { bottom } = event.currentTarget.getBoundingClientRect();
			const below = `${bottom - innerHeight}px`;
			event.currentTarget.style.setProperty("--below", below);
			event.currentTarget.setPointerCapture(event.pointerId);
			window.getSelection()?.removeAllRanges();
		}
		follow(event.currentTarget, distance);
	}

	function onPointerUp(event: PointerEvent<HTMLElement>) {
		const start = swipe.current;
		swipe.current = null;
		if (!start?.moving) return;
		const distance = event.clientX - start.x;
		const speed = Math.abs(distance) / (event.timeStamp - start.time);
		const far = Math.abs(distance) > event.currentTarget.offsetWidth / 4;
		const to = distance < 0 ? next : previous;
		if (to && (far || speed > 0.5)) {
			navigate(to, { viewTransition: true });
			return;
		}
		settle(event.currentTarget);
	}

	function onPointerCancel(event: PointerEvent<HTMLElement>) {
		swipe.current = null;
		settle(event.currentTarget);
	}

	async function settle(page: HTMLElement) {
		page.style.transition = "transform 280ms var(--ease-out)";
		page.style.transform = "translateX(0)";
		await Promise.allSettled(page.getAnimations().map((move) => move.finished));
		if (swipe.current?.moving) return;
		page.style.transition = "none";
		page.style.transform = "";
		page.style.removeProperty("--below");
	}

	return {
		onPointerDown,
		onPointerMove,
		onPointerUp,
		onPointerCancel,
		onDragStart: (event: React.DragEvent) => event.preventDefault(),
	};
}
