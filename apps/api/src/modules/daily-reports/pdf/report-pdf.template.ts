import { formatHoleSize, galPerStroke } from "schema";
import inventoryTemplate from "./assets/inventory.html" with { type: "text" };
import reportTemplate from "./assets/report.html" with { type: "text" };
import { holeCleaningTables } from "./report-pdf.cleaning";
import type { ReportPdfData } from "./report-pdf.data";
import {
  mudProperties,
  solidsAnalysis,
  volumeAccounting,
} from "./report-pdf.fluids";
import {
  type Cell,
  dateLabel,
  escapeHtml,
  fill,
  label,
  paired,
  rawAsset,
  tableRows,
  text,
} from "./report-pdf.format";
import {
  inventoryCells,
  inventoryCosts,
  usedProductCells,
} from "./report-pdf.inventory";

type Pit = ReportPdfData["pits"][number];
const PIT_ROWS = 7;
const INVENTORY_ROWS = 65;

export function reportPdfName({ report, well }: ReportPdfData) {
  const clean = (value: string) =>
    value
      .toWellFormed()
      .replace(/[\p{Cc}<>:"/\\|?*]/gu, "-")
      .trim()
      .slice(0, 60)
      .toWellFormed();
  return `DMR-SAVA-${String(report.report_no).padStart(3, "0")}, ${clean(well.name)}, RIG ${clean(well.rig_name)}, ${report.report_date.replaceAll("-", ".")}.pdf`;
}

function header(data: ReportPdfData) {
  const { report, well, project, pits } = data;
  const mudTypes = new Set(
    pits
      .filter(({ pit }) => pit.type === "active")
      .map(({ reading }) => reading.mud_type)
      .filter(Boolean),
  );
  const currency = { USD: "$", EUR: "€", IRR: "IRR" }[project.currency];
  const values = {
    title: reportPdfName(data).slice(0, -4),
    reportNumber: report.report_no,
    holeSize: formatHoleSize(report.section_hole_size),
    operator: project.operator,
    field: project.field,
    mudType: [...mudTypes].join(" / "),
    wellName: well.name,
    rig: well.rig_name,
    date: dateLabel(report.report_date),
    contractor: project.contractor,
    designation: label(well.designation),
    spudDate: well.spud_date?.split("-").reverse().join("/"),
    depths: paired(report.bit_depth_m, report.bit_td_m, report.bit_tvd_m),
    wellStatus: label(well.status),
    currency,
    ...inventoryCosts(data),
  };
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, escapeHtml(value)]),
  );
}

function pitCells({ pit, reading }: Pit): Cell[] {
  const status = { active: "Act", reserve: "Res", "not mud": "Not mud" }[
    pit.type
  ];
  return [
    `${pit.name} · ${status}`,
    reading.mud_weight,
    reading.volume,
    reading.mud_type,
  ];
}

function pitVolume(pits: Pit[], type: Pit["pit"]["type"]) {
  const readings = pits.filter(({ pit }) => pit.type === type);
  return readings.length
    ? readings.reduce((sum, { reading }) => sum + reading.volume, 0)
    : null;
}

function pitTable(rows: Cell[][]) {
  return tableRows(
    Array.from({ length: PIT_ROWS }, (_, index) => [
      ...(rows[index] ?? Array<Cell>(4).fill(null)),
      ...(rows[index + PIT_ROWS] ?? []),
    ]),
    8,
  );
}

function pumpTable(pumps: ReportPdfData["pumps"]) {
  return Array.from({ length: 3 }, (_, index) => {
    const pump = pumps[index];
    const size = pump
      ? `${pump.liner_diameter} × ${pump.stroke_length} in – ${pump.efficiency}%`
      : "";
    return `<tr><th rowspan="2" scope="rowgroup">${pump ? `#${pump.order}` : ""}</th><th scope="row">${escapeHtml(pump?.model)}</th><td>SPM</td><td></td></tr>
      <tr><td>${escapeHtml(size)}</td><td>Gal/Strk</td><td>${escapeHtml(pump && galPerStroke(pump))}</td></tr>`;
  }).join("");
}

function equipmentTables({
  tools,
  bits,
  intervals,
  inventory,
  equipment,
  pits,
}: ReportPdfData) {
  return {
    tools: [
      ...tools.map((tool) => [
        `${text(tool.length_m)} m, ${text(tool.od_in)} in — ${tool.tool_type}`,
      ]),
      ...bits.map((bit) => [
        `${text(bit.size_in)} in — ${bit.bit_type} Bit${bit.manufacturer ? `, ${bit.manufacturer}` : ""}`,
      ]),
    ],
    profile: intervals.map((item) => [
      `${label(item.interval_type)} ${text(item.od_in ?? item.id_in)} in @ ${text(item.bottom_md_m)} m`,
    ]),
    products: inventory
      .filter((row) => row.daily_used > 0)
      .map(usedProductCells),
    equipment: equipment.map((item) => [
      `${item.manufacturer ? `${item.manufacturer} ` : ""}${label(item.type)} #${item.unit_no}`,
      item.screen_size ?? item.model,
      null,
      null,
      null,
    ]),
    pits: pits.map(pitCells),
  };
}

function operatingValues(data: ReportPdfData) {
  const { mud, rheology, solids, volume, hydraulics, pits } = data;
  const pressure = hydraulics.pressure;
  const mudSample = mud.at(-1);
  const rheologySample = rheology.find(
    (row) => row.sample_no === mudSample?.sample_no,
  );
  const oneDecimal = (value: number | undefined) => value?.toFixed(1);
  return {
    holeVolume: "",
    stringVolume: "",
    annulusVolume: "",
    belowBitVolume: "",
    nonMudVolume: escapeHtml(pitVolume(pits, "not mud")),
    activeVolume: escapeHtml(pitVolume(pits, "active")),
    reserveVolume: escapeHtml(pitVolume(pits, "reserve")),
    circulatingVolume: "",
    flowrate: escapeHtml(hydraulics.flowrate),
    actualWeight: escapeHtml(mudSample?.mud_weight_pcf),
    actualYield: escapeHtml(rheologySample?.yield_point),
    actualFiltrate: escapeHtml(mudSample?.api_filtrate_cc),
    "mud-properties": mudProperties(data),
    accounting: volumeAccounting(volume),
    "solids-analysis": solidsAnalysis(solids.at(-1)),
    hydraulics: tableRows(
      [
        [
          "np / na",
          paired(hydraulics.fluid?.pipe.n, hydraulics.fluid?.annulus.n),
        ],
        [
          "Kp / Ka",
          paired(
            oneDecimal(hydraulics.fluid?.pipe.k),
            oneDecimal(hydraulics.fluid?.annulus.k),
          ),
        ],
        [
          "Bit Press Loss (psi / %)",
          pressure &&
            paired(
              oneDecimal(pressure.bit.pressure_loss_psi),
              pressure.total_pressure_loss_psi > 0
                ? oneDecimal(
                    (100 * pressure.bit.pressure_loss_psi) /
                      pressure.total_pressure_loss_psi,
                  )
                : null,
            ),
        ],
        [
          "Bit HHP / HSI",
          paired(oneDecimal(pressure?.bit.hhp), oneDecimal(pressure?.bit.hsi)),
        ],
        ["hhp system (hp)"],
        [
          "IF / IF per in² (lb / psi)",
          pressure &&
            paired(
              oneDecimal(pressure.bit.impact_force_lbf),
              oneDecimal(pressure.bit.impact_force_lbf / pressure.bit.tfa_in2),
            ),
        ],
        [
          "Jet / Slip Velocity (m/min)",
          pressure &&
            paired(oneDecimal(pressure.bit.jet_velocity_m_s * 60), null),
        ],
        ["Va BHA / DP (m/min)"],
        [
          "ECD @ Shoe / Bit (PCF)",
          paired(
            oneDecimal(pressure?.ecd_at_shoe_pcf ?? undefined),
            oneDecimal(pressure?.ecd_at_bit_pcf),
          ),
        ],
      ],
      2,
    ),
  };
}

function detailedTable(title: string, columns: string[], rows: Cell[][]) {
  if (!rows.length) return "";
  const headers = columns
    .map((column) => `<th scope="col">${escapeHtml(column)}</th>`)
    .join("");
  return `<section><h2>${escapeHtml(title)}</h2><table><thead><tr>${headers}</tr></thead><tbody>${tableRows(rows, columns.length)}</tbody></table></section>`;
}

function continuation(
  data: ReportPdfData,
  sections: ReturnType<typeof equipmentTables>,
  cleaningDetail: ReturnType<typeof holeCleaningTables>["detail"],
) {
  const cleaning = cleaningDetail.map((row) => [
    row.from_md_m,
    row.to_md_m,
    row.annular_velocity_m_min,
    row.slip_velocity_m_min,
    row.transport_velocity_m_min,
    row.transport_ratio_percent,
    row.cuttings_concentration_percent,
    label(row.status),
  ]);
  const blocks = [
    detailedTable(
      "Drilling assembly continued",
      ["Tool"],
      sections.tools.slice(8),
    ),
    detailedTable(
      "Well profile continued",
      ["Interval"],
      sections.profile.slice(8),
    ),
    detailedTable(
      "Pump information continued",
      ["No.", "Model", "Liner × stroke (in)", "Efficiency (%)", "Gal/Strk"],
      data.pumps
        .slice(3)
        .map((pump) => [
          pump.order,
          pump.model,
          `${pump.liner_diameter} × ${pump.stroke_length}`,
          pump.efficiency,
          galPerStroke(pump),
        ]),
    ),
    detailedTable(
      "Surface volumes continued",
      ["Tank / Status", "MW (PCF)", "Volume (bbl)", "Mud Type"],
      sections.pits.slice(PIT_ROWS * 2),
    ),
    detailedTable(
      "Products used continued",
      ["Product", "Package", "Used", "Final", "Cost"],
      sections.products.slice(13),
    ),
    detailedTable(
      "Solids control equipment continued",
      ["Type", "Model or size"],
      sections.equipment.slice(10),
    ),
    detailedTable(
      "Hole cleaning by interval",
      [
        "From MD (m)",
        "To MD (m)",
        "Annular (m/min)",
        "Slip (m/min)",
        "Transport (m/min)",
        "Ratio (%)",
        "Cuttings (%)",
        "Status",
      ],
      cleaning,
    ),
  ].join("");
  return blocks
    ? `<article class="sheet continuation"><h1>DAILY DRILLING FLUIDS REPORT · CONTINUED</h1><p>${escapeHtml(data.well.name)} · Report #${data.report.report_no}</p>${blocks}</article>`
    : "";
}

export function renderReportHtml(data: ReportPdfData) {
  const metadata = header(data);
  const inventory = data.inventory.map(inventoryCells);
  const sections = equipmentTables(data);
  const cleaning = holeCleaningTables(data);
  const extraInventoryLines = data.inventory.reduce(
    (lines, { product }) =>
      lines + Math.max(0, Math.ceil(product.name.length / 20) - 1),
    0,
  );
  const inventoryPage = fill(rawAsset(inventoryTemplate), {
    ...metadata,
    // Let long tables flow across pages, with the column group repeated by Chromium.
    "inventory-rows": tableRows(
      inventory,
      15,
      inventory.length <= 28
        ? INVENTORY_ROWS - extraInventoryLines
        : inventory.length,
    ),
  });
  return fill(rawAsset(reportTemplate), {
    ...metadata,
    ...operatingValues(data),
    "drill-string": tableRows(sections.tools.slice(0, 8), 1, 8),
    "well-profile": tableRows(sections.profile.slice(0, 8), 1, 8),
    pumps: pumpTable(data.pumps),
    "pit-volumes": pitTable(sections.pits),
    activities: tableRows([], 2, 8),
    "selected-stock": tableRows([], 4, 5),
    "products-used": tableRows(sections.products.slice(0, 13), 5, 13),
    "solids-equipment": tableRows(sections.equipment.slice(0, 10), 5, 10),
    "hole-cleaning": cleaning.summary,
    "footer-costs": tableRows(
      [
        [
          null,
          null,
          metadata.dailyCost,
          metadata.monthlyCost,
          metadata.cumulativeCost,
        ],
      ],
      5,
      2,
    ),
    inventoryPages: inventoryPage,
    continuation: continuation(data, sections, cleaning.detail),
  });
}
