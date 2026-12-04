import type { ReactNode } from "react";

export function BackOfficeShell({ children }: { children: ReactNode }) {
  return (
    <div className="back-office-surface min-h-dvh bg-background text-foreground">{children}</div>
  );
}
