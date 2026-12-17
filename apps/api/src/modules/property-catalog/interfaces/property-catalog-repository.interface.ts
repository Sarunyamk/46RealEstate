import type { PropertyInput } from "../schemas/property-catalog.schema.js";
import type { PropertyRoomFacts } from "../schemas/property-room-facts.schema.js";
import type { PropertyArchive } from "../schemas/property-archive.schema.js";
import type { ProjectInput } from "../schemas/project.schema.js";
import type { ProjectUpdate } from "../schemas/project-edit.schema.js";
import type { ProjectEditState, ProjectEditDecision } from "../types/project-edit.types.js";
import type { BuildingInput } from "../schemas/building.schema.js";
import type { CapabilityContext } from "#api/modules/user/interfaces/user-repository.interface";
import type { PropertySnapshot, PropertyUpdate } from "../schemas/property-edit.schema.js";
import type { PropertyAttributeItem } from "../schemas/property-attributes.schema.js";
import type { PropertyAttributeWrite } from "../schemas/property-attribute-write.schema.js";
import type {
  PropertyTypeChangePreviewInput,
  PropertyTypeChangeImpactItem,
} from "../schemas/property-type-change.schema.js";
import type {
  PropertyTypeChangePreviewState,
  PropertyTypeChangePreviewDecision,
} from "../types/property-type-change.types.js";
import type {
  PropertyAttributeWriteState,
  PropertyAttributeWriteDecision,
} from "../types/property-attribute-write.types.js";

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
export interface PropertyRecord extends PropertyRoomFacts {
  id: string;
  propertyCode: string;
  internalName: string;
  propertyType: PropertyTypeChoice & { archived: boolean };
  legacyReference: string | null;
  areaSqm: string | null;
  project: (ProjectChoice & { archived: boolean }) | null;
  building: (Omit<BuildingChoice, "project"> & { archived: boolean }) | null;
  createdById: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}
export type CatalogAuthorization = (context: CapabilityContext) => string | null;
export interface PropertyDetailRecord extends PropertyRecord {
  version: number;
  directProjectId: string | null;
  buildingId: string | null;
}
export interface PropertyEditState {
  snapshot: PropertySnapshot;
  version: number;
  archived: boolean;
  targetPropertyTypeExists: boolean;
  attributeRetirementConfirmationKey: string | null;
}
export type PropertyArchiveDecision =
  | { status: "archive" }
  | { status: "unchanged" | "stale-property" | "version-exhausted" };
export type PropertyEditDecision =
  | { status: "unchanged" }
  | {
      status:
        | "stale-property"
        | "archived-property"
        | "version-exhausted"
        | "missing-type"
        | "attribute-confirmation-required";
    }
  | {
      status: "apply";
      snapshot: PropertySnapshot;
      checkType: boolean;
      checkContext: boolean;
      changedFields: (keyof PropertySnapshot)[];
    };
export interface ProjectRecord {
  id: string;
  projectCode: string;
  nameTh: string;
  nameEn: string;
  createdById: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface ProjectDetailRecord extends ProjectRecord {
  version: number;
  archivedAt: Date | null;
}
type Denied = { status: "invalid-session" | "forbidden" | "busy" };
export interface ProjectChoice {
  id: string;
  projectCode: string;
  nameTh: string;
  nameEn: string;
}
export interface BuildingRecord {
  id: string;
  buildingCode: string;
  nameTh: string;
  nameEn: string;
  project: (ProjectChoice & { archived: boolean }) | null;
  createdById: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface BuildingChoice {
  id: string;
  buildingCode: string;
  nameTh: string;
  nameEn: string;
  project: ProjectChoice | null;
}
export interface PropertyCatalogRepositoryPort {
  previewPropertyTypeChange(
    actor: CatalogActor,
    propertyId: string,
    input: PropertyTypeChangePreviewInput,
    page: CatalogPage,
    authorize: CatalogAuthorization,
    decide: (state: PropertyTypeChangePreviewState) => PropertyTypeChangePreviewDecision,
  ): Promise<
    | Denied
    | { status: "missing-property" | "stale-property" | "missing-type" | "archived-type" }
    | {
        status: "ok";
        propertyId: string;
        propertyCode: string;
        propertyVersion: number;
        targetPropertyType: PropertyTypeChoice & { archived: boolean };
        records: PropertyTypeChangeImpactItem[];
        totalItems: number;
        confirmationKey: string | null;
      }
  >;
  writePropertyAttributes(
    input: PropertyAttributeWrite & CatalogActor & { propertyId: string; correlationId: string },
    authorize: CatalogAuthorization,
    decide: (state: PropertyAttributeWriteState) => PropertyAttributeWriteDecision,
  ): Promise<
    | Denied
    | { status: "missing-property" }
    | Exclude<PropertyAttributeWriteDecision, { status: "apply" } | { status: "unchanged" }>
    | {
        status: "updated" | "unchanged";
        record: { propertyId: string; propertyVersion: number; updatedAt: Date; changed: boolean };
      }
  >;
  readPropertyAttributes(
    actor: CatalogActor,
    propertyId: string,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<
    | Denied
    | { status: "missing-property" }
    | {
        status: "ok";
        propertyId: string;
        propertyCode: string;
        propertyVersion: number;
        records: PropertyAttributeItem[];
        totalItems: number;
      }
  >;
  archiveProperty(
    input: PropertyArchive & CatalogActor & { propertyId: string; correlationId: string },
    authorize: CatalogAuthorization,
    decide: (current: Pick<PropertyEditState, "version" | "archived">) => PropertyArchiveDecision,
  ): Promise<
    | Denied
    | {
        status:
          | "archived"
          | "unchanged"
          | "missing-property"
          | "stale-property"
          | "version-exhausted";
      }
  >;
  readProperty(
    actor: CatalogActor,
    propertyId: string,
    authorize: CatalogAuthorization,
  ): Promise<
    Denied | { status: "missing-property" } | { status: "ok"; record: PropertyDetailRecord }
  >;
  updateProperty(
    input: PropertyUpdate & CatalogActor & { propertyId: string; correlationId: string },
    authorize: CatalogAuthorization,
    decide: (current: PropertyEditState) => PropertyEditDecision,
    acceptsReference: (reference: { archivedAt: Date | null }) => boolean,
  ): Promise<
    | Denied
    | {
        status:
          | "missing-property"
          | "archived-property"
          | "attribute-confirmation-required"
          | "stale-property"
          | "version-exhausted"
          | "missing-type"
          | "archived-type"
          | "missing-project"
          | "archived-project"
          | "missing-building"
          | "archived-building";
      }
    | { status: "updated" | "unchanged"; record: PropertyDetailRecord }
  >;
  createBuilding(
    input: BuildingInput & CatalogActor & { buildingCode: string; correlationId: string },
    authorize: CatalogAuthorization,
    acceptsProject: (project: { archivedAt: Date | null }) => boolean,
  ): Promise<
    | Denied
    | { status: "duplicate-code" | "missing-project" | "archived-project" }
    | { status: "created"; record: BuildingRecord }
  >;
  listBuildings(
    actor: CatalogActor,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "ok"; records: BuildingRecord[]; totalItems: number }>;
  projectChoices(
    actor: CatalogActor,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "ok"; records: ProjectChoice[]; totalItems: number }>;
  createProject(
    input: ProjectInput & CatalogActor & { projectCode: string; correlationId: string },
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "duplicate-code" } | { status: "created"; record: ProjectRecord }>;
  listProjects(
    actor: CatalogActor,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "ok"; records: ProjectRecord[]; totalItems: number }>;
  readProject(
    actor: CatalogActor,
    projectId: string,
    authorize: CatalogAuthorization,
  ): Promise<
    Denied | { status: "missing-project" } | { status: "ok"; record: ProjectDetailRecord }
  >;
  updateProject(
    input: ProjectUpdate & CatalogActor & { projectId: string; correlationId: string },
    authorize: CatalogAuthorization,
    decide: (current: ProjectEditState) => ProjectEditDecision,
  ): Promise<
    | Denied
    | { status: "missing-project" | "archived-project" | "stale-project" | "version-exhausted" }
    | { status: "updated" | "unchanged"; record: ProjectDetailRecord }
  >;
  create(
    input: PropertyInput & CatalogActor & { propertyCode: string; correlationId: string },
    authorize: CatalogAuthorization,
    acceptsReference: (reference: { archivedAt: Date | null }) => boolean,
  ): Promise<
    | Denied
    | {
        status:
          | "missing-type"
          | "archived-type"
          | "duplicate-code"
          | "missing-project"
          | "archived-project"
          | "missing-building"
          | "archived-building";
      }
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
  buildingChoices(
    actor: CatalogActor,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): Promise<Denied | { status: "ok"; records: BuildingChoice[]; totalItems: number }>;
}
