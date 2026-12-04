import type { ReactNode } from "react";

export function BackOfficePanel({ children }: { children: ReactNode }) {
  return (
    <section className="m-auto w-full max-w-md rounded-xl border border-border bg-card px-6 py-8 sm:p-10">
      {children}
    </section>
  );
}
