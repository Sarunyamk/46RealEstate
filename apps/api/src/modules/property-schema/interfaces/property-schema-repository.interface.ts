import type { PROPERTY_TYPE_GROUPS } from "../property-schema.constants.js";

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

export interface PropertyTypePage {
  page: number;
  pageSize: number;
}

export interface PropertyTypeMutationActor {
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
  createType(
    input: PropertyTypeInput & PropertyTypeMutationActor,
    authorize: () => Promise<string | null>,
  ): Promise<
    | { status: "created"; id: string }
    | { status: "invalid-session" | "forbidden" | "duplicate-key" }
  >;
  updateType(
    input: PropertyTypeMutationActor & { typeId: string; changes: PropertyTypeUpdate },
    authorize: () => Promise<string | null>,
  ): Promise<{
    status: "updated" | "unchanged" | "invalid-session" | "forbidden" | "not-found" | "archived";
  }>;
  archiveType(
    input: PropertyTypeMutationActor & { typeId: string },
    authorize: () => Promise<string | null>,
  ): Promise<{
    status: "archived" | "unchanged" | "invalid-session" | "forbidden" | "not-found";
  }>;
  listTypes(
    query: PropertyTypePage,
  ): Promise<{ records: PropertyTypeRecord[]; totalItems: number }>;
}
