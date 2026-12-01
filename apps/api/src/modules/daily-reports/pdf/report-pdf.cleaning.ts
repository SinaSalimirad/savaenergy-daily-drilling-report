import type { ReportPdfData } from "./report-pdf.data";
import { label, tableRows } from "./report-pdf.format";

type CleaningRow = NonNullable<ReportPdfData["hydraulics"]["cleaning"]>[number];

function slotsFor(row: CleaningRow, data: ReportPdfData) {
  const slots = new Set<number>();
  const tools = data.hydraulics.placedTools.filter(
    (tool) => tool.od_in === row.pipe_od_in,
  );
  const walls = data.intervals.filter((wall) => wall.id_in === row.hole_id_in);
  // Hydraulics merges adjacent intervals with the same diameters, even across a tool boundary.
  for (const tool of tools) {
    const drillPipe = /\b(dp|drill pipe)\b/i.test(tool.tool_type);
    for (const wall of walls) {
      const top = Math.max(row.from_md_m, tool.top_md_m, wall.top_md_m);
      const bottom = Math.min(row.to_md_m, tool.bottom_md_m, wall.bottom_md_m);
      if (top < bottom)
        slots.add(
          (drillPipe ? 0 : 2) + (wall.interval_type === "open_hole" ? 1 : 0),
        );
    }
  }
  return slots;
}

export function holeCleaningTables(data: ReportPdfData) {
  const detail = data.hydraulics.cleaning ?? [];
  const columns = Array<CleaningRow | undefined>(4).fill(undefined);
  let needsDetails = false;
  for (const row of detail) {
    const slots = slotsFor(row, data);
    if (slots.size === 0) needsDetails = true;
    for (const slot of slots) {
      const previous = columns[slot];
      // The lowest transport ratio is the limiting interval in each summary column.
      if (
        !previous ||
        row.transport_ratio_percent < previous.transport_ratio_percent
      ) {
        columns[slot] = row;
      }
    }
  }

  return {
    summary: tableRows(
      [
        [
          "Cutting Trans. (m/min)",
          ...columns.map((row) => row?.transport_velocity_m_min),
        ],
        ["Transport Eff. (%)"],
        [
          "Cutting Conc. (%Vol)",
          ...columns.map((row) => row?.cuttings_concentration_percent),
        ],
        [
          "Trans. Ratio (%)",
          ...columns.map((row) => row?.transport_ratio_percent),
        ],
        ["Hole Cleaning", ...columns.map((row) => label(row?.status))],
      ],
      5,
    ),
    detail: needsDetails ? detail : [],
  };
}
