import type {
  PropertyArchiveDecision,
  PropertyEditState,
} from "./interfaces/property-catalog-repository.interface.js";
import { PROPERTY_VERSION_MAX } from "./property-catalog.constants.js";
export function decidePropertyArchive(
  current: Pick<PropertyEditState, "version" | "archived">,
  expectedVersion: number,
): PropertyArchiveDecision {
  // Authorization precedes this policy, including already satisfied archive retries.
  if (current.archived) return { status: "unchanged" };
  if (current.version !== expectedVersion) return { status: "stale-property" };
  if (current.version === PROPERTY_VERSION_MAX) return { status: "version-exhausted" };
  return { status: "archive" };
}
