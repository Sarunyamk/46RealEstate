import { z } from "zod";
import { CATALOG_VERSION_MAX } from "../property-catalog.constants.js";

// Catalog-owned optimistic-concurrency transport shape shared by Property and Project.
export const catalogVersionSchema = z.int().min(1).max(CATALOG_VERSION_MAX);
