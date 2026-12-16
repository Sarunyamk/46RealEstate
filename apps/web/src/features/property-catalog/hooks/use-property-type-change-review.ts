"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { UpdatePropertyData } from "@46/api-client";
import { signInPath } from "@/features/identity/back-office-routes";
import { propertyTypeImpactMessages as labels } from "@/i18n/messages/back-office/property-type-impact.th";
import { loadPropertyTypeImpact } from "../forms/property-type-impact-loader";
import type { PropertyTypeImpact } from "../schemas/property-type-impact.schema";
type Snapshot = UpdatePropertyData["body"]["snapshot"];
type Review = { snapshot: Snapshot; impact: PropertyTypeImpact };

export function usePropertyTypeChangeReview({
  propertyId,
  version,
  save,
  onConflict,
}: {
  propertyId: string | undefined;
  version: number | undefined;
  save: (snapshot: Snapshot, key?: string) => void;
  onConflict: () => void;
}) {
  const router = useRouter(),
    inFlight = useRef(false);
  const [pending, startTransition] = useTransition(),
    [review, setReview] = useState<Review>();
  const [error, setError] = useState("");
  function fail(status: number) {
    if (status === 401) router.replace(signInPath);
    if (status === 404 || status === 409) onConflict();
    setError(
      status === 404 || status === 409
        ? labels.stale
        : status === 403
          ? labels.forbidden
          : status === 400
            ? labels.invalid
            : labels.unavailable,
    );
  }
  function request(snapshot: Snapshot, page = 1, pageSize = 10, baseline?: PropertyTypeImpact) {
    if (inFlight.current || !propertyId || !version) return;
    inFlight.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = await loadPropertyTypeImpact(
          propertyId,
          { expectedPropertyVersion: version, targetPropertyTypeId: snapshot.propertyTypeId },
          page,
          pageSize,
        );
        if (!result.ok) {
          fail(result.status);
          return;
        }
        const impact = result.data;
        if (
          impact.propertyVersion !== version ||
          impact.targetPropertyType.id !== snapshot.propertyTypeId ||
          (baseline &&
            (impact.confirmationKey !== baseline.confirmationKey ||
              impact.propertyCode !== baseline.propertyCode ||
              impact.totalItems !== baseline.totalItems ||
              impact.targetPropertyType.nameTh !== baseline.targetPropertyType.nameTh))
        ) {
          fail(409);
          return;
        }
        if (!impact.requiresConfirmation) {
          save(snapshot);
          return;
        }
        setReview({ snapshot, impact });
      } catch {
        fail(503);
      } finally {
        inFlight.current = false;
      }
    });
  }
  return {
    pending,
    review,
    error,
    request,
    page: (page: number, size: number) => {
      if (review) request(review.snapshot, page, size, review.impact);
    },
    cancel: () => {
      if (!inFlight.current) {
        setReview(undefined);
        setError("");
      }
    },
    reset: () => {
      setReview(undefined);
      setError("");
    },
    confirm: () => {
      if (inFlight.current || error || !review?.impact.confirmationKey) return;
      const selected = review;
      setReview(undefined);
      save(selected.snapshot, selected.impact.confirmationKey!);
    },
  };
}
