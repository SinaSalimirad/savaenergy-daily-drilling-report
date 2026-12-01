import { dailyCost, finalStock } from "../../inventory/inventory.calc";
import type { InventoryDto } from "../../inventory/inventory.mapper";
import type { ReportPdfData } from "./report-pdf.data";
import { type Cell, money } from "./report-pdf.format";

type CostHistoryRow = ReportPdfData["costHistory"][number];

function packageLabel(product: InventoryDto["product"]) {
  if (product.kind === "dimensional")
    return `${product.length_m} × ${product.width_m} m`;
  if (product.package_size === null || product.package_unit === null) return "";
  const units = { mt: "MT", gal: "Gal", l: "L", m3: "m³" };
  const unit = product.package_unit;
  return `${product.package_size} ${unit in units ? units[unit as keyof typeof units] : unit}`;
}

export function inventoryCells(row: InventoryDto, index: number): Cell[] {
  return [
    index + 1,
    row.product.name,
    packageLabel(row.product),
    money(row.unit_price),
    row.initial_stock,
    row.daily_received,
    row.daily_used,
    row.section_used,
    row.monthly_received,
    row.monthly_used,
    row.cumulative_received,
    row.cumulative_used,
    row.cumulative_returned,
    row.final_stock,
    money(row.daily_cost),
  ];
}

export function usedProductCells(row: InventoryDto): Cell[] {
  return [
    row.product.name,
    packageLabel(row.product),
    row.daily_used,
    row.final_stock,
    money(row.daily_cost),
  ];
}

function costOf(row: CostHistoryRow) {
  const stock = finalStock(row.movement);
  const billedQuantity = row.kind === "equipment" ? stock : row.movement.used;
  if (billedQuantity === 0) return 0;
  return dailyCost({ ...row, used: row.movement.used, final_stock: stock });
}

function sumCosts(costs: (number | null)[]) {
  let cents = 0;
  for (const cost of costs) {
    if (cost === null) return null;
    cents += Math.round(cost * 100);
  }
  return costs.length === 0 ? null : cents / 100;
}

export function inventoryCosts({ costHistory, report }: ReportPdfData) {
  // The project price list is the only price source, including for historical movements.
  const costs = costHistory.map((row) => ({ ...row, cost: costOf(row) }));
  const month = report.report_date.slice(0, 7);
  return {
    dailyCost: money(
      sumCosts(
        costs
          .filter((row) => row.date === report.report_date)
          .map((row) => row.cost),
      ),
    ),
    sectionCost: money(
      sumCosts(
        costs
          .filter((row) => row.section === report.section_id)
          .map((row) => row.cost),
      ),
    ),
    monthlyCost: money(
      sumCosts(
        costs
          .filter((row) => row.date.startsWith(month))
          .map((row) => row.cost),
      ),
    ),
    cumulativeCost: money(sumCosts(costs.map((row) => row.cost))),
  };
}
