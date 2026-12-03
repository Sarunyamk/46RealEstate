"use client";

import { useState, useTransition } from "react";

type AuthError = "denied" | "rateLimited" | "unavailable";

export function useAuthAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<AuthError>();

  function submit(endpoint: string, destination: string, request: RequestInit) {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await fetch(endpoint, { ...request, method: "POST" });
        if (result.status === 204) {
          window.location.replace(destination);
          return;
        }
        if (result.status === 429) setError("rateLimited");
        else if (result.status === 400 || result.status === 401) setError("denied");
        else setError("unavailable");
      } catch {
        setError("unavailable");
      }
    });
  }

  return { pending, error, submit };
}
