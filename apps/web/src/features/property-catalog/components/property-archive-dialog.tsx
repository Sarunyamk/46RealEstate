"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ArchivePropertyData } from "@46/api-client";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { Button } from "@46/ui/button";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { signInPath } from "@/features/identity/back-office-routes";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { usePropertyArchiveTarget } from "../hooks/use-property-archive-target";
import { propertyCatalogPath } from "../property-catalog-routes";
import { PropertyArchiveIdentity } from "./property-archive-identity";

export function PropertyArchiveDialog({
  propertyId,
  name,
  propertyCode,
}: {
  propertyId: string;
  name: string;
  propertyCode: string;
}) {
  const router = useRouter(),
    searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  const target = usePropertyArchiveTarget(propertyId);
  const { pending, error, submit, clearError } = useAuthAction((status) => {
    if (status === 401) router.replace(signInPath);
    if (status === 403) return "forbidden";
    if (status === 404) return "missing";
    if (status === 409) return "archiveStale";
    if (status === 400 || status === 413 || status === 415) return "archiveInvalid";
  });
  const message = target.error
    ? labels[target.error]
    : error === "unavailable"
      ? labels.archiveUnconfirmed
      : error
        ? labels[error]
        : "";
  useEffect(() => {
    if (message) feedback.current?.focus();
  }, [message]);
  const blocked = ["forbidden", "missing", "archiveStale", "archiveInvalid"].includes(error ?? "");
  const query = new URLSearchParams(searchParams);
  query.delete("created");
  query.delete("updated");
  query.set("archived", "1");
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        clearError();
        if (next) target.load();
        else {
          target.reset();
          router.refresh();
        }
        setOpen(next);
      }}
    >
      <AlertDialogTrigger
        aria-label={`${labels.archive} ${name} ${propertyCode}`}
        render={<Button variant="outline" className="whitespace-nowrap text-destructive" />}
      >
        {labels.archive}
      </AlertDialogTrigger>
      <AlertDialogContent
        className="back-office-surface text-start"
        aria-busy={pending || target.loading}
      >
        <AlertDialogTitle className="text-lg font-semibold">{labels.archiveTitle}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed">
          {labels.archiveDescription}
        </AlertDialogDescription>
        <PropertyArchiveIdentity
          loading={target.loading}
          target={target.record ?? { internalName: name, propertyCode }}
        />
        {target.loading && (
          <p role="status" className="text-sm text-muted-foreground">
            {labels.archiveLoading}
          </p>
        )}
        {message && (
          <p
            ref={feedback}
            role="alert"
            tabIndex={-1}
            className="text-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"
          >
            {message}
          </p>
        )}
        {message && (
          <Button
            type="button"
            variant="outline"
            disabled={pending || target.loading}
            onClick={() => {
              clearError();
              target.load();
            }}
          >
            {labels.archiveReload}
          </Button>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel disabled={pending}>{labels.cancel}</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={pending || target.loading || !target.record || blocked}
            onClick={() => {
              if (!target.record || target.loading) return;
              const body: ArchivePropertyData["body"] = { expectedVersion: target.record.version };
              submit(
                `/api/properties/${encodeURIComponent(propertyId)}/archive`,
                `${propertyCatalogPath}?${query}`,
                {
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(body),
                },
              );
            }}
          >
            {pending ? labels.archivePending : labels.archiveConfirm}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
