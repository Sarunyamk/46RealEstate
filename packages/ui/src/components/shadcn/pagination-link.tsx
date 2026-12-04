import { cn } from "cn";
import type { ComponentProps } from "react";
import { Button } from "./button";

export function PaginationLink({ className, render, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      nativeButton={!render}
      render={render}
      data-slot="pagination-link"
      className={cn("gap-2 px-2.5 text-sm", className)}
      {...props}
    />
  );
}
