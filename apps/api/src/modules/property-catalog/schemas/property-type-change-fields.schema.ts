import { z } from "zod";

// Shared transport shape for preview output and explicit core-edit acknowledgment.
export const propertyTypeChangeConfirmationKeySchema = z.string().regex(/^[a-f0-9]{64}$/);
