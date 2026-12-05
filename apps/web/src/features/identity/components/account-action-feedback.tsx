"use client";

import { useRef, useState, type ReactNode } from "react";
import { AccountActionFeedbackContext } from "../account-action-feedback-context";

export function AccountActionFeedback({
  children,
  initialMessage = "",
}: {
  children: ReactNode;
  initialMessage?: string | undefined;
}) {
  const [message, announce] = useState(initialMessage);
  const notice = useRef<HTMLParagraphElement>(null);
  return (
    <AccountActionFeedbackContext value={{ announce, notice }}>
      <p
        ref={notice}
        role="status"
        tabIndex={-1}
        className={
          message
            ? "rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-success focus-visible:outline-2 focus-visible:outline-ring"
            : "sr-only"
        }
      >
        {message}
      </p>
      {children}
    </AccountActionFeedbackContext>
  );
}
