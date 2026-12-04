"use client";

import { createContext, type RefObject } from "react";

export const AccountStatusFeedbackContext = createContext<{
  announce: (message: string) => void;
  notice: RefObject<HTMLParagraphElement | null>;
} | null>(null);
