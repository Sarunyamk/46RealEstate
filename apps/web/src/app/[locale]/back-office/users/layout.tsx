import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { signInPath } from "@/features/identity/back-office-routes";
import { readBackOfficeSession } from "@/server/auth/session";

export default async function UsersLayout({ children }: { children: ReactNode }) {
  const session = await readBackOfficeSession();
  if (session === "signed-out") redirect(signInPath);
  return children;
}
