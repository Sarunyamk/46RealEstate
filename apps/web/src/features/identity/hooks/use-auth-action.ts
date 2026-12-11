"use client";

import { useState, useTransition } from "react";

type AuthError = "denied" | "rateLimited" | "unavailable";

export function useAuthAction<ErrorCode extends string = AuthError>(
  mapError?: (status: number) => ErrorCode | undefined,
) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<AuthError | ErrorCode>();

  function submit(
    endpoint: string,
    destination: string | (() => void),
    request: RequestInit,
    successStatus: 200 | 201 | 202 | 204 = 204,
  ) {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await fetch(endpoint, { ...request, method: request.method ?? "POST" });
        if (result.status === successStatus) {
          if (typeof destination === "string") window.location.replace(destination);
          else destination();
          return;
        }
        const mappedError = mapError?.(result.status);
        if (mappedError) setError(mappedError);
        else if (result.status === 429) setError("rateLimited");
        else if (result.status === 400 || result.status === 401) setError("denied");
        else setError("unavailable");
      } catch {
        setError("unavailable");
      }
    });
  }

  return { pending, error, submit, clearError: () => setError(undefined) };
}
