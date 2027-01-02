import { photoLimitBytes } from "@sohala/shared";

export const uploadSide = 1600;
const pickLimitBytes = 5 * 1024 * 1024;
const tooBig = "Photo is over 5 MB";

export function photoProblem(error: unknown, say: (text: string) => string) {
	return say(
		error instanceof Error && error.message === tooBig
			? "This photo is over 5 MB. Choose a smaller one."
			: "This photo did not open. Try another one.",
	);
}
const demoSide = 640;

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
	return new Promise<Blob>((resolve, reject) => {
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("Not encoded"))),
			type,
			quality,
		);
	});
}

function fillWhiteBehind(canvas: HTMLCanvasElement) {
	const brush = canvas.getContext("2d");
	if (!brush) return;
	brush.globalCompositeOperation = "destination-over";
	brush.fillStyle = "#fff";
	brush.fillRect(0, 0, canvas.width, canvas.height);
}

export async function compressPhoto(file: Blob, longestSide = uploadSide) {
	if (file.size > pickLimitBytes) throw new Error(tooBig);
	const image = await createImageBitmap(file);
	const scale = Math.min(1, longestSide / Math.max(image.width, image.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(image.width * scale));
	canvas.height = Math.max(1, Math.round(image.height * scale));
	canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
	image.close();

	let type = "image/webp";
	let quality = 0.8;
	let photo = await encode(canvas, type, quality);
	if (photo.type !== type) {
		type = "image/jpeg";
		quality = 0.82;
		fillWhiteBehind(canvas);
		photo = await encode(canvas, type, quality);
	}
	while (photo.size > photoLimitBytes && quality > 0.2) {
		quality -= 0.1;
		photo = await encode(canvas, type, quality);
	}
	if (photo.size > photoLimitBytes) throw new Error("Photo is too large");
	return photo;
}

export async function photoFrom(file: File, longestSide = demoSide) {
	const photo = await compressPhoto(file, longestSide);
	return new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(photo);
	});
}
