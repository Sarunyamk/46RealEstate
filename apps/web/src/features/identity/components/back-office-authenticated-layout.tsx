import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { readBackOfficeSession } from "@/server/auth/session";
import { signInPath } from "../back-office-routes";

export async function BackOfficeAuthenticatedLayout({ children }: { children: ReactNode }) {
  const session = await readBackOfficeSession();
  if (session === "signed-out") redirect(signInPath);
  return children;
}
