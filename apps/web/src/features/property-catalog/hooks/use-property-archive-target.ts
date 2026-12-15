"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signInPath } from "@/features/identity/back-office-routes";
import { loadPropertyEditor } from "../forms/property-editor-loader";
import type { PropertyEditorData } from "../forms/property-editor.schema";

type Target = Pick<PropertyEditorData, "internalName" | "propertyCode" | "version">;
export function usePropertyArchiveTarget(propertyId: string) {
  const router = useRouter();
  const active = useRef<AbortController | null>(null);
  const [record, setRecord] = useState<Target>();
  const [error, setError] = useState<"forbidden" | "missing" | "unavailable">();
  const [loading, startTransition] = useTransition();
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  function reset() {
    active.current?.abort();
    active.current = null;
    setRecord(undefined);
    setError(undefined);
  }
  function load() {
    reset();
    const controller = new AbortController();
    active.current = controller;
    startTransition(async () => {
      const result = await loadPropertyEditor(propertyId, controller.signal);
      if (active.current !== controller) return;
      active.current = null;
      if (result.status === "signed-out") {
        router.replace(signInPath);
        return;
      }
      if (result.status !== "ok") {
        setError(result.status);
        return;
      }
      setRecord({
        internalName: result.data.internalName,
        propertyCode: result.data.propertyCode,
        version: result.data.version,
      });
    });
  }
  return { record, error, loading, load, reset };
}
