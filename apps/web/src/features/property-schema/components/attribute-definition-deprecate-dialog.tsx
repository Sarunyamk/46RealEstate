"use client";

import type { DeprecateAttributeDefinitionData } from "@46/api-client";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { Button } from "@46/ui/button";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { attributeDefinitionsPath } from "../attribute-definition-routes";

export function AttributeDefinitionDeprecateDialog({
  definitionId,
  name,
  version,
}: {
  definitionId: string;
  name: string;
  version: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState({ definitionId, name, version });
  const feedback = useRef<HTMLParagraphElement>(null);
  const { pending, error, submit, clearError } = useAuthAction((status) => {
    if (status === 400 || status === 413) return "deprecationInvalid";
    if (status === 403) return "forbidden";
    if (status === 404) return "missing";
    if (status === 409) return "deprecationStale";
  });
  useEffect(() => {
    if (error) feedback.current?.focus();
  }, [error]);
  const query = new URLSearchParams(searchParams);
  query.delete("created");
  query.set("deprecated", "1");
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (next) {
          setTarget({ definitionId, name, version });
          clearError();
        } else router.refresh();
        setOpen(next);
      }}
    >
      <AlertDialogTrigger
        aria-label={`${labels.deprecate} ${name}`}
        render={<Button variant="outline" className="whitespace-nowrap text-destructive" />}
      >
        {labels.deprecate}
      </AlertDialogTrigger>
      <AlertDialogContent className="back-office-surface text-start" aria-busy={pending}>
        <AlertDialogTitle className="text-lg font-semibold">
          {labels.deprecationTitle}
        </AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed wrap-anywhere">
          <strong className="mb-2 block text-foreground">{target.name}</strong>
          {labels.deprecationDescription}
        </AlertDialogDescription>
        {error && (
          <p
            ref={feedback}
            role="alert"
            tabIndex={-1}
            className="text-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"
          >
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
              const body: DeprecateAttributeDefinitionData["body"] = {
                expectedVersion: target.version,
              };
              submit(
                `/api/attribute-definitions/${encodeURIComponent(target.definitionId)}/deprecate`,
                `${attributeDefinitionsPath}?${query}`,
                { headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
              );
            }}
          >
            {pending ? labels.deprecationPending : labels.deprecate}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
