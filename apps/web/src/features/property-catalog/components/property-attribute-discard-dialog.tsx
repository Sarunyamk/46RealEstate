"use client";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { Button } from "@46/ui/button";
import { propertyAttributeFormMessages as labels } from "@/i18n/messages/back-office/property-attribute-form.th";

export function PropertyAttributeDiscardDialog({
  open,
  close,
  discard,
}: {
  open: boolean;
  close: () => void;
  discard: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <AlertDialogContent className="back-office-surface">
        <AlertDialogTitle className="text-lg font-semibold">{labels.discardTitle}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed">
          {labels.discardDescription}
        </AlertDialogDescription>
        <div className="flex flex-wrap justify-end gap-3">
          <AlertDialogCancel>{labels.keepEditing}</AlertDialogCancel>
          <Button type="button" variant="destructive" onClick={discard}>
            {labels.discard}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
