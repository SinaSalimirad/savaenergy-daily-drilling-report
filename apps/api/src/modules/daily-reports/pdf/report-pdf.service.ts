import { loadReportPdfData } from "./report-pdf.data";
import { renderReportPdf } from "./report-pdf.renderer";
import { renderReportHtml, reportPdfName } from "./report-pdf.template";

export async function downloadDailyReportPdf(
  reportId: string,
  inline: boolean,
) {
  const data = await loadReportPdfData(reportId);
  const pdf = await renderReportPdf(renderReportHtml(data));
  const filename = reportPdfName(data);
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_");
  const utf8 = encodeURIComponent(filename).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${fallback}"; filename*=UTF-8''${utf8}`,
      "Cache-Control": "no-store",
    },
  });
}
