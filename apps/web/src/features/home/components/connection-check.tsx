"use client";

import { Button } from "@46/ui/button";
import { useState } from "react";

export function ConnectionCheck({
  initialAlive,
  check,
  connected,
  unavailable,
}: {
  initialAlive: boolean;
  check: string;
  connected: string;
  unavailable: string;
}) {
  const [alive, setAlive] = useState(initialAlive);
  const [pending, setPending] = useState(false);

  async function refresh() {
    setPending(true);
    try {
      const response = await fetch("/api/health/live", {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      setAlive(response.ok);
    } catch {
      setAlive(false);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button onClick={refresh} disabled={pending}>
        {check}
      </Button>
      <p role="status" aria-busy={pending} className="text-muted-foreground">
        {alive ? connected : unavailable}
      </p>
    </div>
  );
}
