"use client";

import type { ChangeAccountStatusData } from "@46/api-client";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { Button } from "@46/ui/button";
import { useRouter } from "next/navigation";
import { useContext, useRef, useState, useTransition } from "react";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { AccountStatusFeedbackContext } from "../account-status-feedback-context";
import { signInPath } from "../back-office-routes";

export function AccountStatusDialog({
  userId,
  displayName,
  status,
  labels,
}: {
  userId: string;
  displayName: string;
  status: ChangeAccountStatusData["body"]["status"];
  labels: BackOfficeMessages["accounts"]["actions"];
}) {
  const router = useRouter();
  const feedback = useContext(AccountStatusFeedbackContext);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const succeeded = useRef(false);
  const copy = labels[status];

  function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setError("");
    startTransition(async () => {
      try {
        const body: ChangeAccountStatusData["body"] = { status };
        const response = await fetch(`/api/users/${encodeURIComponent(userId)}/status`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 204) {
          succeeded.current = true;
          feedback?.announce(`${copy.success} — ${displayName}`);
          setOpen(false);
          router.refresh();
        } else if (response.status === 401) {
          router.replace(signInPath);
        } else if (response.status === 403) {
          setError(labels.forbidden);
        } else if (response.status === 404 || response.status === 409) {
          setError(labels.conflict);
        } else {
          setError(labels.unavailable);
        }
      } catch {
        setError(labels.unavailable);
      } finally {
        inFlight.current = false;
      }
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (inFlight.current) return;
        if (nextOpen) {
          setError("");
          succeeded.current = false;
        }
        setOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger
        aria-label={`${copy.button} ${displayName}`}
        render={<Button variant="outline" className="whitespace-nowrap" />}
      >
        {copy.button}
      </AlertDialogTrigger>
      <AlertDialogContent
        className="back-office-surface text-start"
        finalFocus={() => (succeeded.current ? (feedback?.notice.current ?? true) : true)}
        aria-busy={pending}
      >
        <AlertDialogTitle className="text-lg font-semibold">{copy.title}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed">
          <strong className="block text-foreground">{displayName}</strong>
          {copy.description}
        </AlertDialogDescription>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel disabled={pending}>{labels.cancel}</AlertDialogCancel>
          <Button
            type="button"
            variant={status === "DISABLED" ? "destructive" : "primary"}
            disabled={pending}
            onClick={confirm}
          >
            {pending ? labels.pending : copy.button}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
