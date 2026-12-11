"use client";

import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { Button } from "@46/ui/button";
import { Skeleton } from "@46/ui/skeleton";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { AttributeDefinitionForm } from "../forms/attribute-definition-form";
import {
  propertyTypeChoicePageSchema,
  PROPERTY_TYPE_PICKER_PAGE_SIZE,
  type PropertyTypeChoicePage,
} from "../forms/property-type-choice.schema";

export function AttributeDefinitionEditDialog({
  item,
}: {
  item: ListAttributeDefinitionsResponse["items"][number];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [types, setTypes] = useState<PropertyTypeChoicePage>();
  const [error, setError] = useState("");
  const [loading, startTransition] = useTransition();
  const feedback = useRef<HTMLParagraphElement>(null);
  const generation = useRef(0);
  function load() {
    const attempt = ++generation.current;
    setTypes(undefined);
    setError("");
    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/property-types?page=1&pageSize=${PROPERTY_TYPE_PICKER_PAGE_SIZE}`,
          { cache: "no-store", signal: AbortSignal.timeout(8000) },
        );
        if (attempt !== generation.current) return;
        if (!response.ok) {
          setError(
            response.status === 403
              ? labels.forbidden
              : response.status === 401
                ? labels.denied
                : labels.unavailable,
          );
          return;
        }
        const parsed = propertyTypeChoicePageSchema.safeParse(await response.json());
        if (attempt !== generation.current) return;
        if (parsed.success) setTypes(parsed.data);
        else setError(labels.unavailable);
      } catch {
        if (attempt === generation.current) setError(labels.unavailable);
      }
    });
  }
  function cancel() {
    generation.current++;
    setOpen(false);
    router.refresh();
  }
  return (
    <div>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (busy) return;
          setOpen(next);
          if (next) {
            setSaved(false);
            load();
          } else generation.current++;
        }}
      >
        <AlertDialogTrigger
          aria-label={`${labels.edit} ${item.labelTh}`}
          render={<Button variant="outline" />}
        >
          {labels.edit}
        </AlertDialogTrigger>
        <AlertDialogContent
          className="back-office-surface max-w-4xl text-start"
          aria-busy={busy || loading}
          finalFocus={() => (saved ? (feedback.current ?? true) : true)}
        >
          <AlertDialogTitle className="text-xl font-semibold">
            {labels.edit} · {item.labelTh}
          </AlertDialogTitle>
          <AlertDialogDescription>{labels.editDescription}</AlertDialogDescription>
          {types ? (
            <AttributeDefinitionForm
              types={types}
              initial={item}
              onBusyChange={setBusy}
              onCancel={cancel}
              onSaved={() => {
                setBusy(false);
                setSaved(true);
                setOpen(false);
                router.refresh();
              }}
            />
          ) : (
            <div className="grid gap-4">
              {error ? (
                <p role="alert" className="text-destructive">
                  {error}
                </p>
              ) : (
                <>
                  <p role="status">{labels.loadingEdit}</p>
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-32 w-full" />
                </>
              )}
              <div className="flex gap-3">
                {error && (
                  <Button type="button" variant="outline" disabled={loading} onClick={load}>
                    {labels.retry}
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={cancel}>
                  {labels.cancel}
                </Button>
              </div>
            </div>
          )}
        </AlertDialogContent>
      </AlertDialog>
      <p
        ref={feedback}
        role="status"
        tabIndex={-1}
        className={saved ? "mt-2 text-sm text-success" : "sr-only"}
      >
        {saved ? labels.savedChanges : ""}
      </p>
    </div>
  );
}
