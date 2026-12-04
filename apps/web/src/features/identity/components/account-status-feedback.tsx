"use client";

import { useRef, useState, type ReactNode } from "react";
import { AccountStatusFeedbackContext } from "../account-status-feedback-context";

export function AccountStatusFeedback({ children }: { children: ReactNode }) {
  const [message, announce] = useState("");
  const notice = useRef<HTMLParagraphElement>(null);
  return (
    <AccountStatusFeedbackContext value={{ announce, notice }}>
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
    </AccountStatusFeedbackContext>
  );
}
