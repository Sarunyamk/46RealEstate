"use client";
import type { ComponentProps } from "react";
import { PropertyForm } from "./property-form";
export function PropertyCreateForm(
  props: Pick<ComponentProps<typeof PropertyForm>, "types" | "projects" | "buildings">,
) {
  return <PropertyForm {...props} />;
}
