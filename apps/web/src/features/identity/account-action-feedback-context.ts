"use client";

import { createContext, type RefObject } from "react";

export const AccountActionFeedbackContext = createContext<{
  announce: (message: string) => void;
  notice: RefObject<HTMLParagraphElement | null>;
} | null>(null);
