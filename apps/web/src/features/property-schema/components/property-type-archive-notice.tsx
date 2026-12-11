"use client";

import { useEffect, useRef } from "react";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";

export function PropertyTypeArchiveNotice() {
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    notice.current?.focus();
  }, []);
  return (
    <p
      ref={notice}
      role="status"
      tabIndex={-1}
      className="rounded-lg border border-success/30 bg-success/10 p-4 text-success focus-visible:outline-2 focus-visible:outline-ring"
    >
      {labels.archiveSuccess}
    </p>
  );
}
