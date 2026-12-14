import type { PropertyInput } from "../schemas/property-catalog.schema.js";
import type { CapabilityContext } from "#api/modules/user/interfaces/user-repository.interface";

export const PROPERTY_CATALOG_REPOSITORY = Symbol("PROPERTY_CATALOG_REPOSITORY");
export interface CatalogActor {
  actorId: string;
  actorSessionId: string;
}
export interface CatalogPage {
  page: number;
  pageSize: 10 | 25 | 50 | 100;
}
export interface PropertyTypeChoice {
  id: string;
  nameTh: string;
  nameEn: string;
}
export interface PropertyRecord {
  id: string;
  propertyCode: string;
  internalName: string;
  propertyType: PropertyTypeChoice & { archived: boolean };
  legacyReference: string | null;
  areaSqm: string | null;
  createdById: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}
export type CatalogAuthorization = (context: CapabilityContext) => string | null;
type Denied = { status: "invalid-session" | "forbidden" | "busy" };
export interface PropertyCatalogRepositoryPort {
  create(
    input: PropertyInput & CatalogActor & { propertyCode: string; correlationId: string },
    authorize: CatalogAuthorization,
    acceptsType: (type: { archivedAt: Date | null }) => boolean,
  ): Promise<
    | Denied
    | { status: "missing-type" | "archived-type" | "duplicate-code" }
    | { status: "created"; record: PropertyRecord }
  >;
  list(
    actor: CatalogActor,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "ok"; records: PropertyRecord[]; totalItems: number }>;
  typeChoices(
    actor: CatalogActor,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "ok"; records: PropertyTypeChoice[]; totalItems: number }>;
}
