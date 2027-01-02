import { unzip, zip } from "./zip";

export type Cell = string | number;
export type SheetData = { name: string; rows: Cell[][] };

const mainSpace = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const linkSpace =
	"http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageSpace = "http://schemas.openxmlformats.org/package/2006";
const typeBase = "application/vnd.openxmlformats-officedocument";
const dayMs = 24 * 60 * 60 * 1000;
const excelStart = Date.UTC(1899, 11, 30);
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function escapeXml(text: string) {
	return text
		.replace(/[^\t\n\r\u0020-\uFFFD]/g, "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function cellXml(value: Cell, isHeading: boolean) {
	if (typeof value === "number") return `<c><v>${value}</v></c>`;
	if (isoDate.test(value)) {
		const day = (Date.parse(value) - excelStart) / dayMs;
		return `<c s="2"><v>${day}</v></c>`;
	}
	const text = escapeXml(value);
	return `<c t="inlineStr"${isHeading ? ' s="1"' : ""}><is><t xml:space="preserve">${text}</t></is></c>`;
}

function sheetXml({ rows }: SheetData) {
	const body = rows.map(
		(cells, index) =>
			`<row>${cells.map((cell) => cellXml(cell, index === 0)).join("")}</row>`,
	);
	return `<worksheet xmlns="${mainSpace}"><cols><col min="1" max="20" width="20" customWidth="1"/></cols><sheetData>${body.join("")}</sheetData></worksheet>`;
}

const plainFont = '<sz val="11"/><name val="Calibri"/>';
const plainStyle = 'numFmtId="0" fontId="0" fillId="0" borderId="0"';
const stylesXml = [
	`<styleSheet xmlns="${mainSpace}">`,
	'<numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mm\\-yyyy"/></numFmts>',
	`<fonts count="2"><font>${plainFont}</font><font><b/>${plainFont}</font></fonts>`,
	'<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>',
	'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>',
	`<cellStyleXfs count="1"><xf ${plainStyle}/></cellStyleXfs>`,
	`<cellXfs count="3"><xf ${plainStyle} xfId="0"/>`,
	'<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
	'<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>',
	'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
	"</styleSheet>",
].join("");

export function writeXlsx(sheets: SheetData[]) {
	const list = [...sheets.entries()].map(([index, sheet]) => ({
		...sheet,
		number: index + 1,
	}));
	const link = (id: string, type: string, target: string) =>
		`<Relationship Id="${id}" Type="${linkSpace}/${type}" Target="${target}"/>`;
	const type = (part: string, name: string) =>
		`<Override PartName="/${part}" ContentType="${typeBase}.spreadsheetml.${name}+xml"/>`;
	const parts: Record<string, string> = {
		"[Content_Types].xml": `<Types xmlns="${packageSpace}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>${type("xl/workbook.xml", "sheet.main")}${type("xl/styles.xml", "styles")}${list.map(({ number }) => type(`xl/worksheets/sheet${number}.xml`, "worksheet")).join("")}</Types>`,
		"_rels/.rels": `<Relationships xmlns="${packageSpace}/relationships">${link("rId1", "officeDocument", "xl/workbook.xml")}</Relationships>`,
		"xl/workbook.xml": `<workbook xmlns="${mainSpace}" xmlns:r="${linkSpace}"><sheets>${list.map(({ name, number }) => `<sheet name="${escapeXml(name)}" sheetId="${number}" r:id="rId${number}"/>`).join("")}</sheets></workbook>`,
		"xl/_rels/workbook.xml.rels": `<Relationships xmlns="${packageSpace}/relationships">${list.map(({ number }) => link(`rId${number}`, "worksheet", `worksheets/sheet${number}.xml`)).join("")}${link("styles", "styles", "styles.xml")}</Relationships>`,
		"xl/styles.xml": stylesXml,
	};
	for (const sheet of list) {
		parts[`xl/worksheets/sheet${sheet.number}.xml`] = sheetXml(sheet);
	}
	for (const [name, text] of Object.entries(parts)) {
		parts[name] = `<?xml version="1.0" encoding="UTF-8"?>${text}`;
	}
	return zip(parts, `${typeBase}.spreadsheetml.sheet`);
}

function textIn(element: Element) {
	return [...element.getElementsByTagNameNS("*", "t")]
		.filter((node) => node.parentElement?.localName !== "rPh")
		.map((node) => node.textContent)
		.join("");
}

function columnOf(place: string) {
	const letters = [...place.replace(/\d/g, "")];
	const number = letters.reduce(
		(sum, letter) => sum * 26 + letter.charCodeAt(0) - 64,
		0,
	);
	return number - 1;
}

async function readXlsx(file: File): Promise<Cell[][]> {
	const read = await unzip(file);
	const xmlOf = async (name: string) =>
		new DOMParser().parseFromString(
			(await read(name)) || "<none/>",
			"application/xml",
		);
	const all = (parent: Document | Element, name: string) => [
		...parent.getElementsByTagNameNS("*", name),
	];
	const [firstSheet] = all(await xmlOf("xl/workbook.xml"), "sheet");
	const id =
		firstSheet?.getAttributeNS(linkSpace, "id") ??
		firstSheet?.getAttribute("r:id");
	const target = all(await xmlOf("xl/_rels/workbook.xml.rels"), "Relationship")
		.find((link) => link.getAttribute("Id") === id)
		?.getAttribute("Target");
	if (!target) throw new Error("No sheet in this file");
	const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
	const shared = all(await xmlOf("xl/sharedStrings.xml"), "si").map(textIn);

	return all(await xmlOf(path), "row").map((row) => {
		const cells: Cell[] = [];
		for (const cell of all(row, "c")) {
			const place = cell.getAttribute("r");
			const column = place ? columnOf(place) : cells.length;
			const type = cell.getAttribute("t");
			const value = all(cell, "v")[0]?.textContent ?? "";
			if (type === "s") cells[column] = shared[Number(value)] ?? "";
			else if (type === "inlineStr") cells[column] = textIn(cell);
			else if (value && (!type || type === "n")) cells[column] = Number(value);
			else cells[column] = value;
		}
		return Array.from(cells, (cell) => cell ?? "");
	});
}

function readCsv(text: string): Cell[][] {
	const rows: string[][] = [[""]];
	let isQuoted = false;
	const clean = text.replace(/^\uFEFF/, "").replaceAll("\r\n", "\n");
	const [firstLine] = clean.split("\n");
	const comma = firstLine.includes(",") ? "," : ";";
	for (let index = 0; index < clean.length; index++) {
		const letter = clean[index];
		const row = rows[rows.length - 1];
		if (letter === '"' && isQuoted && clean[index + 1] === '"') {
			row[row.length - 1] += '"';
			index++;
		} else if (letter === '"') isQuoted = !isQuoted;
		else if (letter === comma && !isQuoted) row.push("");
		else if (letter === "\n" && !isQuoted) rows.push([""]);
		else row[row.length - 1] += letter;
	}
	return rows;
}

export async function readSheet(file: File) {
	const rows = file.name.toLowerCase().endsWith(".csv")
		? readCsv(await file.text())
		: await readXlsx(file);
	return rows.filter((row) => row.some((cell) => String(cell).trim()));
}

export function dateFrom(cell: Cell = "") {
	if (typeof cell === "number") {
		return new Date(excelStart + Math.floor(cell) * dayMs)
			.toISOString()
			.slice(0, 10);
	}
	const text = cell.trim().replace(/T[\d:.]+Z?$/, "");
	const indian = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
	const day = indian
		? `${indian[3]}-${indian[2].padStart(2, "0")}-${indian[1].padStart(2, "0")}`
		: text;
	const isReal =
		isoDate.test(day) &&
		new Date(`${day}T00:00:00Z`).toJSON()?.slice(0, 10) === day;
	return isReal ? day : "";
}

export function timeFrom(cell: Cell = "") {
	if (typeof cell === "number") {
		const minutes = Math.round((cell % 1) * 24 * 60);
		const two = (value: number) => String(value).padStart(2, "0");
		return `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`;
	}
	const parts = cell
		.trim()
		.toLowerCase()
		.match(/^(\d{1,2})[:.](\d{2})(?::\d{2})?\s*(am|pm)?$/);
	if (!parts) return "";
	const [, hours, minutes, half] = parts;
	const hour = half ? (Number(hours) % 12) + (half === "pm" ? 12 : 0) : +hours;
	if (hour > 23 || Number(minutes) > 59) return "";
	return `${String(hour).padStart(2, "0")}:${minutes}`;
}

export function saveFile(name: string, file: Blob) {
	const link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
