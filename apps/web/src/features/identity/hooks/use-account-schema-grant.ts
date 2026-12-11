"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signInPath } from "../back-office-routes";
import type { AccountSchemaGrant } from "../forms/account-schema-grant.schema";

type GrantReadState =
  | { status: "loading" }
  | { status: "ready"; data: AccountSchemaGrant }
  | { status: "error"; forbidden: boolean };

export function useAccountSchemaGrant(path: string) {
  const router = useRouter();
  const [state, setState] = useState<GrantReadState>({ status: "loading" });
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function load() {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setState({ status: "loading" });
    try {
      const response = await fetch(path, {
        cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        router.replace(signInPath);
        return;
      }
      if (!response.ok) {
        setState({
          status: "error",
          forbidden: response.status === 403 || response.status === 404,
        });
        return;
      }
      const data: AccountSchemaGrant = await response.json();
      if (!controller.signal.aborted) setState({ status: "ready", data });
    } catch {
      if (!controller.signal.aborted) setState({ status: "error", forbidden: false });
    }
  }
  return { state, load };
}
