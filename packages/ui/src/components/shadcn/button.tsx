"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cn } from "cn";
import type { ComponentProps } from "react";

// Adapted from the shadcn/ui Base UI button for the Foundation theme.

const variants = {
  primary: "bg-primary text-primary-foreground",
  outline: "border border-border bg-card text-foreground hover:bg-muted",
  ghost: "bg-transparent text-foreground hover:bg-muted",
  destructive: "bg-destructive text-destructive-foreground",
};

export function Button({
  className,
  variant = "primary",
  ...props
}: ComponentProps<typeof ButtonPrimitive> & { variant?: keyof typeof variants }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={(state) =>
        cn(
          "inline-flex min-h-11 items-center justify-center rounded-md px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60",
          variants[variant],
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
}
