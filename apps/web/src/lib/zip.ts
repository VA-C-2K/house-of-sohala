const crcTable = Array.from({ length: 256 }, (_, index) => {
	let value = index;
	for (let bit = 0; bit < 8; bit++) {
		value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
	}
	return value >>> 0;
});

const newYear1980 = 0x21;

function checksum(bytes: Uint8Array) {
	let value = 0xffffffff;
	for (const byte of bytes) {
		value = (value >>> 8) ^ crcTable[(value ^ byte) & 255];
	}
	return (value ^ 0xffffffff) >>> 0;
}

function numbers(...parts: [size: 2 | 4, value: number][]) {
	const total = parts.reduce((sum, [size]) => sum + size, 0);
	const view = new DataView(new ArrayBuffer(total));
	let place = 0;
	for (const [size, value] of parts) {
		if (size === 2) view.setUint16(place, value, true);
		else view.setUint32(place, value, true);
		place += size;
	}
	return new Uint8Array(view.buffer);
}

export function zip(files: Record<string, string>, type: string) {
	const encoder = new TextEncoder();
	const bodies: Uint8Array<ArrayBuffer>[] = [];
	const index: Uint8Array<ArrayBuffer>[] = [];
	let offset = 0;
	let indexSize = 0;
	for (const [name, text] of Object.entries(files)) {
		const nameBytes = encoder.encode(name);
		const bytes = encoder.encode(text);
		const shared = numbers(
			[2, 20],
			[2, 0],
			[2, 0],
			[2, 0],
			[2, newYear1980],
			[4, checksum(bytes)],
			[4, bytes.length],
			[4, bytes.length],
			[2, nameBytes.length],
			[2, 0],
		);
		const extra = numbers([2, 0], [2, 0], [2, 0], [4, 0], [4, offset]);
		bodies.push(numbers([4, 0x04034b50]), shared, nameBytes, bytes);
		index.push(numbers([4, 0x02014b50], [2, 20]), shared, extra, nameBytes);
		offset += 30 + nameBytes.length + bytes.length;
		indexSize += 46 + nameBytes.length;
	}
	const count = Object.keys(files).length;
	const end = numbers(
		[4, 0x06054b50],
		[2, 0],
		[2, 0],
		[2, count],
		[2, count],
		[4, indexSize],
		[4, offset],
		[2, 0],
	);
	return new Blob([...bodies, ...index, end], { type });
}

export async function unzip(file: File) {
	const buffer = await file.arrayBuffer();
	const view = new DataView(buffer);
	const decoder = new TextDecoder();
	const nameAt = (place: number, length: number) =>
		decoder.decode(new Uint8Array(buffer, place, length));
	let end = buffer.byteLength - 22;
	while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
	if (end < 0) throw new Error("Not a zip file");

	const places = new Map<string, number>();
	let place = view.getUint32(end + 16, true);
	for (let left = view.getUint16(end + 10, true); left > 0; left--) {
		const nameLength = view.getUint16(place + 28, true);
		const extraLength = view.getUint16(place + 30, true);
		const noteLength = view.getUint16(place + 32, true);
		places.set(nameAt(place + 46, nameLength), place);
		place += 46 + nameLength + extraLength + noteLength;
	}

	return async function read(name: string) {
		const entry = places.get(name);
		if (entry === undefined) return "";
		const isPacked = view.getUint16(entry + 10, true) === 8;
		const size = view.getUint32(entry + 20, true);
		const start = view.getUint32(entry + 42, true);
		const nameLength = view.getUint16(start + 26, true);
		const extraLength = view.getUint16(start + 28, true);
		const from = start + 30 + nameLength + extraLength;
		const body = new Blob([buffer.slice(from, from + size)]);
		if (!isPacked) return body.text();
		const unpacked = new DecompressionStream("deflate-raw");
		return new Response(body.stream().pipeThrough(unpacked)).text();
	};
}
