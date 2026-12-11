"use client";

import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { Button } from "@46/ui/button";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";
import { propertyTypesPath } from "../property-type-routes";

export function PropertyTypeArchiveDialog({ typeId, name }: { typeId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const searchParams = useSearchParams();
  const { pending, error, submit } = useAuthAction((status) => {
    if (status === 403) return "forbidden";
    if (status === 404) return "archiveConflict";
  });
  const query = new URLSearchParams(searchParams);
  query.delete("created");
  query.set("archived", "1");
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <AlertDialogTrigger
        aria-label={`${labels.archive} ${name}`}
        render={<Button variant="outline" className="whitespace-nowrap" />}
      >
        {labels.archive}
      </AlertDialogTrigger>
      <AlertDialogContent className="back-office-surface text-start" aria-busy={pending}>
        <AlertDialogTitle className="text-lg font-semibold">{labels.archiveTitle}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed wrap-anywhere">
          <strong className="block text-foreground">{name}</strong>
          {labels.archiveDescription}
        </AlertDialogDescription>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {labels[error]}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel disabled={pending}>{labels.cancel}</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              submit(
                `/api/property-types/${encodeURIComponent(typeId)}/archive`,
                `${propertyTypesPath}?${query}`,
                {},
              );
            }}
          >
            {pending ? labels.archivePending : labels.archive}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
