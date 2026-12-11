import type { PROPERTY_TYPE_GROUPS } from "../property-schema.constants.js";
import type {
  AttributeDefinitionInput,
  AttributeDefinitionRecord,
  AttributeDefinitionUpdate,
} from "../schemas/attribute-definition.schema.js";

export const PROPERTY_SCHEMA_REPOSITORY = Symbol("PROPERTY_SCHEMA_REPOSITORY");

export interface PropertyTypeInput {
  key: string;
  group: (typeof PROPERTY_TYPE_GROUPS)[number];
  nameTh: string;
  nameEn: string;
}

export interface PropertyTypeRecord extends PropertyTypeInput {
  id: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PropertySchemaPage {
  page: number;
  pageSize: number;
}

export interface PropertySchemaMutationActor {
  actorId: string;
  actorSessionId: string;
  correlationId: string;
}

export interface PropertyTypeUpdate {
  nameTh?: string;
  nameEn?: string;
  group?: PropertyTypeInput["group"];
}

export interface PropertySchemaRepositoryPort {
  deprecateAttribute(
    input: PropertySchemaMutationActor & { definitionId: string; expectedVersion: number },
    authorize: () => Promise<string | null>,
  ): Promise<{
    status:
      | "deprecated"
      | "unchanged"
      | "invalid-session"
      | "forbidden"
      | "not-found"
      | "stale-version";
  }>;
  updateAttribute(
    input: PropertySchemaMutationActor & {
      definitionId: string;
      update: AttributeDefinitionUpdate;
    },
    authorize: () => Promise<string | null>,
    revise: (
      current: AttributeDefinitionRecord,
    ) =>
      | { status: "invalid-input" }
      | { status: "unchanged" }
      | { status: "changed"; snapshot: AttributeDefinitionInput },
  ): Promise<
    | { status: "updated" | "unchanged"; id: string; versionId: string; version: number }
    | {
        status:
          | "invalid-session"
          | "forbidden"
          | "not-found"
          | "deprecated"
          | "stale-version"
          | "invalid-input"
          | "invalid-types";
      }
  >;
  createAttribute(
    input: AttributeDefinitionInput & PropertySchemaMutationActor,
    authorize: () => Promise<string | null>,
  ): Promise<
    | { status: "created"; id: string; versionId: string; version: 1 }
    | { status: "invalid-session" | "forbidden" | "duplicate-key" | "invalid-types" }
  >;
  listAttributes(
    query: PropertySchemaPage,
  ): Promise<{ records: AttributeDefinitionRecord[]; totalItems: number }>;
  createType(
    input: PropertyTypeInput & PropertySchemaMutationActor,
    authorize: () => Promise<string | null>,
  ): Promise<
    | { status: "created"; id: string }
    | { status: "invalid-session" | "forbidden" | "duplicate-key" }
  >;
  updateType(
    input: PropertySchemaMutationActor & { typeId: string; changes: PropertyTypeUpdate },
    authorize: () => Promise<string | null>,
  ): Promise<{
    status: "updated" | "unchanged" | "invalid-session" | "forbidden" | "not-found" | "archived";
  }>;
  archiveType(
    input: PropertySchemaMutationActor & { typeId: string },
    authorize: () => Promise<string | null>,
  ): Promise<{
    status: "archived" | "unchanged" | "invalid-session" | "forbidden" | "not-found";
  }>;
  listTypes(
    query: PropertySchemaPage,
  ): Promise<{ records: PropertyTypeRecord[]; totalItems: number }>;
}
