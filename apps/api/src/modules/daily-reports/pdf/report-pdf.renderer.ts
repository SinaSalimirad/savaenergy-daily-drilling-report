import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import { env } from "../../../config/env";
import { AppError } from "../../../lib/errors";
import { logger } from "../../../lib/logger";
import style from "./assets/report.css" with { type: "text" };
import brandPath from "./assets/sava-energy.png" with { type: "file" };
import { rawAsset } from "./report-pdf.format";

const RENDER_TIMEOUT_MS = 30_000;

function brandFile() {
  const path = rawAsset(brandPath);
  return Bun.file(isAbsolute(path) ? path : new URL(path, import.meta.url));
}

async function renderWithGotenberg(html: string) {
  const form = new FormData();
  form.append("files", new Blob([html], { type: "text/html" }), "index.html");
  form.append(
    "files",
    new Blob([rawAsset(style)], { type: "text/css" }),
    "report.css",
  );
  form.append("files", brandFile(), "sava-energy.png");
  form.append("preferCssPageSize", "true");
  for (const edge of ["Top", "Bottom", "Left", "Right"])
    form.append(`margin${edge}`, "0");

  const base = `${env.PDF_RENDERER_URL.replace(/\/$/, "")}/`;
  const response = await fetch(new URL("forms/chromium/convert/html", base), {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(RENDER_TIMEOUT_MS),
  });
  if (
    !response.ok ||
    !response.headers.get("content-type")?.startsWith("application/pdf")
  ) {
    await response.body?.cancel();
    throw new Error(`The PDF renderer returned HTTP ${response.status}.`);
  }
  return response.arrayBuffer();
}

async function renderWithChromium(executable: string, html: string) {
  const directory = await mkdtemp(join(tmpdir(), "sava-report-pdf-"));
  const index = join(directory, "index.html");
  const output = join(directory, "report.pdf");
  try {
    await Promise.all([
      Bun.write(index, html),
      Bun.write(join(directory, "report.css"), rawAsset(style)),
      Bun.write(join(directory, "sava-energy.png"), brandFile()),
    ]);
    const process = Bun.spawn(
      [
        executable,
        "--headless",
        "--disable-gpu",
        "--no-first-run",
        "--disable-background-networking",
        "--no-pdf-header-footer",
        `--user-data-dir=${join(directory, "profile")}`,
        `--print-to-pdf=${output}`,
        pathToFileURL(index).href,
      ],
      {
        stdout: "ignore",
        stderr: "ignore",
        signal: AbortSignal.timeout(RENDER_TIMEOUT_MS),
      },
    );
    if ((await process.exited) !== 0)
      throw new Error("Chromium failed to print the report.");
    return await Bun.file(output).arrayBuffer();
  } finally {
    await rm(directory, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    }).catch((error: unknown) => {
      logger.warning("Could not remove temporary PDF files", { error });
    });
  }
}

export async function renderReportPdf(html: string) {
  try {
    const pdf = env.PDF_CHROMIUM_PATH
      ? await renderWithChromium(env.PDF_CHROMIUM_PATH, html)
      : await renderWithGotenberg(html);
    if (new TextDecoder().decode(pdf.slice(0, 5)) !== "%PDF-") {
      throw new Error("The PDF renderer returned invalid data.");
    }
    return pdf;
  } catch (error) {
    logger.error("Daily report PDF could not be rendered", { error });
    throw new AppError(
      503,
      "PDF_UNAVAILABLE",
      "PDF generation is temporarily unavailable.",
    );
  }
}
