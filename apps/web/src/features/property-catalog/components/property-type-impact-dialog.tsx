"use client";
import type { RefObject } from "react";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { Button } from "@46/ui/button";
import { Skeleton } from "@46/ui/skeleton";
import { propertyTypeImpactMessages as labels } from "@/i18n/messages/back-office/property-type-impact.th";
import type { PropertyTypeImpact } from "../schemas/property-type-impact.schema";
import { PropertyTypeImpactPagination } from "./property-type-impact-pagination";

export function PropertyTypeImpactDialog({
  impact,
  pending,
  error,
  cancel,
  confirm,
  onPage,
  returnFocus,
}: {
  impact: PropertyTypeImpact | undefined;
  pending: boolean;
  error: string;
  cancel: () => void;
  confirm: () => void;
  onPage: (page: number, size: number) => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <AlertDialog
      open={!!impact}
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <AlertDialogContent
        className="back-office-surface max-w-2xl"
        aria-busy={pending}
        finalFocus={returnFocus}
      >
        <AlertDialogTitle className="text-lg font-semibold">{labels.title}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed">
          {labels.description}
        </AlertDialogDescription>
        {impact && (
          <>
            <div className="grid gap-2 rounded-lg border border-border bg-muted/30 p-4">
              <p className="font-semibold wrap-anywhere">
                {labels.target}: {impact.targetPropertyType.nameTh}
              </p>
              <p>
                {labels.count}: {impact.totalItems} {labels.unit}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{labels.history}</p>
            {pending ? (
              <div role="status" className="grid gap-3">
                <span className="sr-only">{labels.loading}</span>
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <ol
                start={(impact.page - 1) * impact.pageSize + 1}
                className="grid list-decimal gap-2 ps-7"
              >
                {impact.items.map((item, index) => (
                  <li key={index} className="rounded-lg border border-border p-3">
                    <p className="font-medium wrap-anywhere">{item.labelTh}</p>
                    <p className="text-sm text-muted-foreground">
                      {labels.version} {item.version}
                    </p>
                  </li>
                ))}
              </ol>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <PropertyTypeImpactPagination
              impact={impact}
              pending={pending || !!error}
              onPage={onPage}
            />
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialogCancel disabled={pending}>{labels.cancel}</AlertDialogCancel>
              <Button type="button" disabled={pending || !!error} onClick={confirm}>
                {labels.confirm}
              </Button>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
