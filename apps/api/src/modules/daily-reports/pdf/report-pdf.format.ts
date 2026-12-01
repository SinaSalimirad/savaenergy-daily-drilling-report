export type Cell = string | number | null | undefined;

// TypeScript uses the default asset types, while Bun loads these imports using their attributes.
export function rawAsset(asset: unknown) {
  if (typeof asset !== "string")
    throw new Error("Could not load a report PDF asset.");
  return asset;
}

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 3,
});
const costFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

export function text(cell: Cell): string {
  if (typeof cell === "number")
    return Number.isFinite(cell) ? numberFormat.format(cell) : "";
  return cell ?? "";
}

export function money(value: number | null) {
  return value === null ? "" : costFormat.format(value);
}

export function dateLabel(date: string) {
  return dateFormat.format(new Date(date)).replaceAll(" ", "-");
}

export function paired(...cells: Cell[]) {
  return cells.some((cell) => cell != null && cell !== "")
    ? cells.map(text).join(" / ")
    : "";
}

export function label(value: string | null | undefined) {
  return (value ?? "")
    .replaceAll("_", " ")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function escapeHtml(value: Cell) {
  return text(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function tableRows(
  rows: Cell[][],
  columns: number,
  minimum = rows.length,
) {
  return Array.from({ length: Math.max(rows.length, minimum) }, (_, index) => {
    const cells = Array.from(
      { length: columns },
      (_, column) => `<td>${escapeHtml(rows[index]?.[column])}</td>`,
    );
    return `<tr>${cells.join("")}</tr>`;
  }).join("");
}

export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{\{([\w-]+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(values, key))
      throw new Error(`Missing PDF template value: ${key}`);
    return values[key] as string;
  });
}
