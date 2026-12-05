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

export interface PropertySchemaRepositoryPort {
  createType(
    input: PropertyTypeInput & { actorId: string; actorSessionId: string; correlationId: string },
    authorize: () => Promise<string | null>,
  ): Promise<
    | { status: "created"; id: string }
    | { status: "invalid-session" | "forbidden" | "duplicate-key" }
  >;
  listTypes(
    query: PropertyTypePage,
  ): Promise<{ records: PropertyTypeRecord[]; totalItems: number }>;
}
