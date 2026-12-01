import { apiUrl } from "@/lib/api-client";
import { unwrap } from "@/lib/api-error";

async function getReportPdf(reportId: string) {
  const response = await fetch(
    `${apiUrl.replace(/\/$/, "")}/daily-reports/${encodeURIComponent(reportId)}/pdf?mode=inline`,
  );
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    unwrap({ data: null, error: { status: response.status, value: body } });
  }
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const encodedName = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  const filename = encodedName
    ? decodeURIComponent(encodedName)
    : "daily-report.pdf";
  return { filename, blob: await response.blob() };
}

export async function downloadReportPdf(reportId: string) {
  const { filename, blob } = await getReportPdf(reportId);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start reading the download before releasing it.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
