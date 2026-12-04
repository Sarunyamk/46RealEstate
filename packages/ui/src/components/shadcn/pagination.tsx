import { cn } from "cn";
import type { ComponentProps } from "react";

export function Pagination({ className, ...props }: ComponentProps<"nav">) {
  return <nav data-slot="pagination" className={cn("flex items-center", className)} {...props} />;
}
