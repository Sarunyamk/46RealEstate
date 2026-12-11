"use client";

import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { Button } from "@46/ui/button";
import { useRouter } from "next/navigation";
import { useContext, useRef, useState, useTransition, type ReactNode } from "react";
import { AccountActionFeedbackContext } from "../account-action-feedback-context";
import { signInPath } from "../back-office-routes";

export function AccountActionDialog({
  displayName,
  requestPath,
  request,
  labels,
  destructive = false,
  children,
  onOpen,
  onConflict,
}: {
  displayName: string;
  requestPath: string;
  request: RequestInit | null;
  labels: {
    button: string;
    confirm?: string;
    title: string;
    description: string;
    success: string;
    pending: string;
    cancel: string;
    forbidden: string;
    conflict: string;
    unavailable: string;
  };
  destructive?: boolean;
  children?: ReactNode;
  onOpen?: () => void;
  onConflict?: () => void;
}) {
  const router = useRouter();
  const feedback = useContext(AccountActionFeedbackContext);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const succeeded = useRef(false);

  function confirm() {
    if (!request || inFlight.current) return;
    inFlight.current = true;
    setError("");
    startTransition(async () => {
      try {
        const response = await fetch(requestPath, {
          ...request,
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 204) {
          succeeded.current = true;
          feedback?.announce(`${labels.success} — ${displayName}`);
          setOpen(false);
          router.refresh();
        } else if (response.status === 401) {
          router.replace(signInPath);
        } else if (response.status === 403) {
          setError(labels.forbidden);
        } else if (response.status === 404 || response.status === 409) {
          setError(labels.conflict);
          onConflict?.();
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
          onOpen?.();
        }
        setOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger
        aria-label={`${labels.button} ${displayName}`}
        render={<Button variant="outline" className="whitespace-nowrap" />}
      >
        {labels.button}
      </AlertDialogTrigger>
      <AlertDialogContent
        className="back-office-surface text-start"
        finalFocus={() => (succeeded.current ? (feedback?.notice.current ?? true) : true)}
        aria-busy={pending}
      >
        <AlertDialogTitle className="text-lg font-semibold">{labels.title}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed wrap-anywhere">
          <strong className="block text-foreground">{displayName}</strong>
          {labels.description}
        </AlertDialogDescription>
        {children && <fieldset disabled={pending}>{children}</fieldset>}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel disabled={pending}>{labels.cancel}</AlertDialogCancel>
          <Button
            type="button"
            variant={destructive ? "destructive" : "primary"}
            disabled={pending || !request}
            onClick={confirm}
          >
            {pending ? labels.pending : (labels.confirm ?? labels.button)}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
