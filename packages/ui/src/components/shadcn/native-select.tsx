import { cn } from "cn";
import type { ComponentProps } from "react";

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <div
      className={cn("relative w-fit has-[select:disabled]:opacity-50", className)}
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        className="min-h-11 w-full appearance-none rounded-lg border border-input bg-card py-1 pe-8 ps-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 size-1.5 -translate-y-2/3 rotate-45 border-end border-b border-muted-foreground"
        data-slot="native-select-icon"
      />
    </div>
  );
}
