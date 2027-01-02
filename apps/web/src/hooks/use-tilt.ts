import { type PointerEvent, type UIEvent, useRef } from "react";

const mostTilt = 9;

export function useTilt() {
	const last = useRef({ place: 0, time: 0 });
	const rest = useRef(0);

	function move(box: HTMLElement, place: number, time: number) {
		const gap = time - last.current.time;
		const speed = (place - last.current.place) / gap;
		last.current = { place, time };
		if (gap <= 0 || gap > 80) return;
		const tilt = Math.max(-mostTilt, Math.min(mostTilt, speed * 6));
		box.style.setProperty("--tilt", `${tilt}deg`);
		box.dataset.tilting = "true";
		clearTimeout(rest.current);
		rest.current = window.setTimeout(() => {
			box.style.removeProperty("--tilt");
			delete box.dataset.tilting;
		}, 80);
	}

	return {
		onPointerMove: (event: PointerEvent<HTMLElement>) => {
			if (event.buttons === 0) return;
			move(event.currentTarget, event.clientX, event.timeStamp);
		},
		onScroll: (event: UIEvent<HTMLElement>) => {
			const box = event.currentTarget;
			move(box, -box.scrollLeft, event.timeStamp);
		},
	};
}
