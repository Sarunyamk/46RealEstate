import "server-only";
import {
  listAuditEvents,
  type ListAuditEventsData,
  type ListAuditEventsResponse,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";

export function readBackOfficeAuditEvents(query: NonNullable<ListAuditEventsData["query"]> | null) {
  return readBackOfficeList<ListAuditEventsResponse>(
    query ? (token) => listAuditEvents({ ...getNestApiOptions(), auth: token, query }) : null,
  );
}
