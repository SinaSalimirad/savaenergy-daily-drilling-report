import { MAX_SAMPLES_PER_REPORT } from "schema";
import type { ReportPdfData } from "./report-pdf.data";
import { type Cell, paired, tableRows } from "./report-pdf.format";

type Samples = Pick<ReportPdfData, "mud" | "rheology" | "solids">;

function sampleCells(
  mud: Samples["mud"][number] | undefined,
  rheology: Samples["rheology"][number] | undefined,
  solids: Samples["solids"][number] | undefined,
): Cell[] {
  return [
    mud?.sample_from,
    mud?.sample_time ?? rheology?.sample_time ?? solids?.sample_time,
    mud?.flowline_temp_f,
    paired(mud?.depth_m, mud?.tvd_m),
    paired(mud?.mud_weight_pcf, mud?.mud_temp_f),
    mud?.funnel_viscosity,
    rheology?.temperature_f,
    paired(rheology?.r600, rheology?.r300),
    paired(rheology?.r200, rheology?.r100),
    paired(rheology?.r6, rheology?.r3),
    rheology?.plastic_viscosity,
    rheology?.yield_point,
    paired(rheology?.gel_10s, rheology?.gel_10m, rheology?.gel_30m),
    mud?.api_filtrate_cc,
    mud?.hthp_filtrate_cc,
    paired(mud?.api_cake, mud?.hthp_cake),
    paired(mud?.oil_percent, mud?.water_percent),
    mud?.solids_percent,
    mud?.sand_percent,
    mud?.mbt_lb_bbl,
    paired(mud?.ph, mud?.ph_temp_f),
    mud?.alkalinity_mud_ml,
    paired(mud?.pf_ml, mud?.mf_ml),
    mud?.chloride_mg_l,
    solids?.salt_weight_percent,
    mud?.total_hardness_mg_l,
    null,
    null,
    null,
    mud?.glycol_percent,
  ];
}

const sampleLabels = [
  ["Sample from", ""],
  ["Time", ""],
  ["FlowLine Temp", "°F"],
  ["Depth / TVD", "m"],
  ["Mud Weight / Temp", "PCF / °F"],
  ["Funnel Viscosity", "sec/qt"],
  ["Rheology Temp", "°F"],
  ["R600 / R300", ""],
  ["R200 / R100", ""],
  ["R6 / R3", ""],
  ["PV", "cP"],
  ["YP", "lb/100ft²"],
  ["10s / 10m / 30m", "Gel lb/100ft²"],
  ["API Fluid Loss", "cc/30min"],
  ["HTHP Fluid Loss / Press", "cc/30min – psi"],
  ["Cake API / HTHP", "1/32″"],
  ["Oil / Water", "%Vol"],
  ["Solids", "%Vol"],
  ["Sand", "%Vol"],
  ["MBT", "lb/bbl"],
  ["pH / Temp", "°F"],
  ["Alkal Mud (Pm)", "ml"],
  ["Pf / Mf", ""],
  ["Chlorides", "mg/L"],
  ["NaCl", "%Wt / lb/bbl"],
  ["Total Hardness / Calcium", "mg/L"],
  ["PV / YP", "cP, gr/100cm²"],
  ["10s / 10m / 30m", "Gel gr/100cm²"],
  ["KCl", "%Wt / lb/bbl"],
  ["Glycol (CPG)", "%Vol"],
];

export function mudProperties({ mud, rheology, solids }: Samples) {
  const columns = Array.from({ length: MAX_SAMPLES_PER_REPORT }, (_, index) => {
    const sampleNo = index + 1;
    return sampleCells(
      mud.find((row) => row.sample_no === sampleNo),
      rheology.find((row) => row.sample_no === sampleNo),
      solids.find((row) => row.sample_no === sampleNo),
    );
  });
  return tableRows(
    sampleLabels.map((row, i) => [
      ...row,
      ...columns.map((column) => column[i]),
    ]),
    5,
    33,
  );
}

export function solidsAnalysis(solids: Samples["solids"][number] | undefined) {
  return tableRows(
    [
      ["NaCl", solids?.salt_weight_percent],
      ["KCl", null],
      ["Salt water S.G.", solids?.salt_water_sg],
      ["Solids Avg SG", solids?.average_solids_sg],
      ["Corrected Solids", solids?.corrected_solids_percent],
      [
        "Bentonite",
        paired(solids?.bentonite_percent, solids?.bentonite_lb_bbl),
      ],
      [
        "Low Gravity",
        paired(solids?.low_gravity_percent, solids?.low_gravity_lb_bbl),
      ],
      [
        "High Gravity",
        paired(solids?.high_gravity_percent, solids?.high_gravity_lb_bbl),
      ],
    ],
    2,
    9,
  );
}

const accountingRows = [
  ["Start Volume", "start_volume", "start_volume_bbl"],
  ["Water Added", "water_added", "water_added_bbl"],
  ["Chemical Vol.", "chemical_volume", "chemical_volume_bbl"],
  ["Diesel Added", "diesel_added", "diesel_added_bbl"],
  ["Received", "received", "received_bbl"],
  ["Return", "returned", "returned_bbl"],
  ["Built", "built", null],
  ["Dumped", "dumped", "dumped_bbl"],
  ["Shakers", "shakers", "shakers_bbl"],
  ["Evaporation", "evaporation", "evaporation_bbl"],
  ["Super Clone", "super_clone", "super_clone_bbl"],
  ["Trip Loss", "trip_loss", "trip_loss_bbl"],
  ["Desander & Desilter", "desander_desilter", "desander_desilter_bbl"],
  ["Pit Cleaning", "pit_cleaning", "pit_cleaning_bbl"],
  ["Other", "other", "other_bbl"],
  ["Formation", "formation", "formation_bbl"],
  ["Left in Hole", "left_in_hole", "left_in_hole_bbl"],
  ["Total Losses", "total_losses", null],
  ["End Volume", "end_volume", null],
] as const;

export function volumeAccounting(volume: ReportPdfData["volume"]) {
  const inputs = { ...volume.accounting, ...volume.losses };
  const hasDaily = Object.values(inputs).some((value) => value !== null);
  return tableRows(
    accountingRows.map(([name, key, input]) => [
      name,
      input && key !== "start_volume"
        ? inputs[input]
        : hasDaily || volume.daily[key] !== 0
          ? volume.daily[key]
          : null,
      hasDaily || volume.section[key] !== 0 ? volume.section[key] : null,
      hasDaily || volume.well[key] !== 0 ? volume.well[key] : null,
    ]),
    4,
  );
}
