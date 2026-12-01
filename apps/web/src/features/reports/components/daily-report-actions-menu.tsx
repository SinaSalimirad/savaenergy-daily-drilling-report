"use client";

import { useMutation } from "@tanstack/react-query";
import {
  DownloadIcon,
  LoaderCircleIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DailyReport } from "../api";
import { downloadReportPdf } from "../download-report-pdf";
import { DeleteDailyReportDialog } from "./delete-daily-report-dialog";
import { EditDailyReportDialog } from "./edit-daily-report-dialog";

// Edit and Delete open a dialog, which lives outside the menu: the menu content unmounts as
// soon as an item is clicked, and it would take the dialog with it. Reports have no archive.
type OpenDialog = "edit" | "delete" | null;

export function DailyReportActionsMenu({ report }: { report: DailyReport }) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const pdf = useMutation({ mutationFn: downloadReportPdf });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for report ${report.report_no} of ${report.well_name}`}
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="flex min-w-52 flex-col gap-1 p-1.5"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Report actions</DropdownMenuLabel>
          </DropdownMenuGroup>

          <DropdownMenuItem
            className="px-2 py-2"
            disabled={pdf.isPending}
            onClick={() => pdf.mutate(report.id)}
          >
            {pdf.isPending ? (
              <LoaderCircleIcon className="animate-spin" />
            ) : (
              <DownloadIcon />
            )}
            {pdf.isPending ? "Generating PDF…" : "Download PDF"}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="px-2 py-2"
            onClick={() => setOpenDialog("edit")}
          >
            <PencilIcon />
            Edit report
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="px-2 py-2"
            onClick={() => setOpenDialog("delete")}
          >
            <Trash2Icon />
            Delete report
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <EditDailyReportDialog
        report={report}
        open={openDialog === "edit"}
        onOpenChange={(open) => setOpenDialog(open ? "edit" : null)}
      />
      <DeleteDailyReportDialog
        report={report}
        open={openDialog === "delete"}
        onOpenChange={(open) => setOpenDialog(open ? "delete" : null)}
      />
    </>
  );
}
