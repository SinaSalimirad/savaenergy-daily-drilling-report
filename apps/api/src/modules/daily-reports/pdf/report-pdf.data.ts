import { and, asc, eq, lte } from "drizzle-orm";
import { db, type Transaction } from "../../../db";
import {
  dailyReports,
  productInventories,
  products,
  projectProducts,
  pumps,
  solidControlEquipment,
} from "../../../db/schema";
import { notFound } from "../../../lib/errors";
import { findBits } from "../../bits/bit.repository";
import { findDrillStringTools } from "../../drill-string/drill-string-tool.repository";
import { getHydraulicResults } from "../../hydraulics/hydraulics.service";
import { listInventory } from "../../inventory/inventory.service";
import { toMudSampleDto } from "../../mud-samples/mud-sample.mapper";
import { findMudSamples } from "../../mud-samples/mud-sample.repository";
import { findPitReadings } from "../../pit-readings/pit-reading.repository";
import { findProjectById } from "../../projects/project.repository";
import { toRheologyReadingDto } from "../../rheology/rheology.mapper";
import { findRheologyReadings } from "../../rheology/rheology.repository";
import { listSolidsAnalyses } from "../../solids-analysis/solids-analysis.service";
import { getVolumeSheet } from "../../volumes/volume.service";
import { findWellboreIntervals } from "../../wellbore-intervals/wellbore-interval.repository";
import { findWellById } from "../../wells/well.repository";
import { findDailyReportById } from "../daily-report.repository";

function findInventoryCostHistory(
  wellId: string,
  date: string,
  tx: Transaction,
) {
  return tx
    .select({
      date: dailyReports.report_date,
      section: dailyReports.section_id,
      movement: productInventories,
      price: projectProducts.price,
      kind: products.kind,
      length_m: products.length_m,
      width_m: products.width_m,
    })
    .from(productInventories)
    .innerJoin(dailyReports, eq(dailyReports.id, productInventories.report_id))
    .innerJoin(
      projectProducts,
      eq(projectProducts.id, productInventories.project_product_id),
    )
    .innerJoin(products, eq(products.id, projectProducts.product_id))
    .where(
      and(
        eq(dailyReports.well_id, wellId),
        lte(dailyReports.report_date, date),
      ),
    );
}

async function loadReport(reportId: string, tx: Transaction) {
  const report = await findDailyReportById(reportId, tx);
  if (!report) throw notFound("Daily report");
  const well = await findWellById(report.well_id, tx);
  if (!well) throw notFound("Well");
  const project = await findProjectById(well.project_id, tx);
  if (!project) throw notFound("Project");

  const query = { report_id: reportId };
  const inventory = await listInventory(query, tx);
  const costHistory = await findInventoryCostHistory(
    well.id,
    report.report_date,
    tx,
  );
  const volume = await getVolumeSheet(query, tx);
  const pits = await findPitReadings(reportId, tx);
  const mud = await findMudSamples(reportId, tx);
  const rheology = await findRheologyReadings(reportId, tx);
  const solids = await listSolidsAnalyses(query, tx);
  const hydraulics = await getHydraulicResults(reportId, tx);
  const tools = await findDrillStringTools(reportId, tx);
  const bits = await findBits(reportId, tx);
  const intervals = await findWellboreIntervals(reportId, tx);
  const pumpRows = await tx
    .select()
    .from(pumps)
    .where(eq(pumps.project_id, project.id))
    .orderBy(asc(pumps.order));
  const equipment = await tx
    .select()
    .from(solidControlEquipment)
    .where(eq(solidControlEquipment.project_id, project.id))
    .orderBy(asc(solidControlEquipment.order));

  return {
    report,
    well,
    project,
    inventory,
    costHistory,
    volume,
    pits,
    solids,
    hydraulics,
    tools,
    bits,
    intervals,
    pumps: pumpRows,
    equipment,
    mud: mud.map(toMudSampleDto),
    rheology: rheology.map(toRheologyReadingDto),
  };
}

export function loadReportPdfData(reportId: string) {
  // The download combines several sections. Keep all reads on the same database snapshot.
  return db.transaction((tx) => loadReport(reportId, tx), {
    isolationLevel: "repeatable read",
    accessMode: "read only",
  });
}

export type ReportPdfData = Awaited<ReturnType<typeof loadReportPdfData>>;
