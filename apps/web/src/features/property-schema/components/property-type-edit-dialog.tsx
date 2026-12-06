"use client";

import type { ListPropertyTypesResponse } from "@46/api-client";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { Button } from "@46/ui/button";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";
import { PropertyTypeForm } from "../forms/property-type-form";

export function PropertyTypeEditDialog({
  type,
}: {
  type: ListPropertyTypesResponse["items"][number];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  return (
    <div>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!busy) {
            setOpen(next);
            if (next) setSaved(false);
          }
        }}
      >
        <AlertDialogTrigger
          aria-label={`${labels.edit} ${type.nameTh}`}
          render={<Button variant="outline" />}
        >
          {labels.edit}
        </AlertDialogTrigger>
        <AlertDialogContent
          className="back-office-surface max-h-[calc(100dvh-2rem)] overflow-y-auto text-start"
          aria-busy={busy}
          finalFocus={() => (saved ? (feedback.current ?? true) : true)}
        >
          <AlertDialogTitle className="text-lg font-semibold">{labels.edit}</AlertDialogTitle>
          <AlertDialogDescription>{labels.editDescription}</AlertDialogDescription>
          <PropertyTypeForm
            initial={type}
            onCancel={() => setOpen(false)}
            onBusyChange={setBusy}
            onSaved={() => {
              setSaved(true);
              setOpen(false);
              router.refresh();
            }}
          />
        </AlertDialogContent>
      </AlertDialog>
      <p
        ref={feedback}
        role="status"
        tabIndex={-1}
        className={saved ? "mt-2 text-sm text-success" : "sr-only"}
      >
        {saved ? labels.editSuccess : ""}
      </p>
    </div>
  );
}
