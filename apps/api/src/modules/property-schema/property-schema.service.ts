import { Inject, Injectable } from "@nestjs/common";
import { UserService } from "#api/modules/user/user.service";
import {
  PROPERTY_SCHEMA_REPOSITORY,
  type PropertySchemaRepositoryPort,
  type PropertySchemaPage,
} from "./interfaces/property-schema-repository.interface.js";
import {
  PROPERTY_SCHEMA_MANAGE_CAPABILITY,
  PROPERTY_SCHEMA_MAX_PAGE,
} from "./property-schema.constants.js";
import {
  attributeDefinitionInputSchema,
  attributeDefinitionUpdateSchema,
  type AttributeDefinitionInput,
} from "./schemas/attribute-definition.schema.js";
import type { PropertySchemaMutationActor } from "./interfaces/property-schema-repository.interface.js";
import { attributeDefinitionDeprecationSchema } from "./schemas/attribute-definition-lifecycle.schema.js";

@Injectable()
export class PropertySchemaService {
  constructor(
    private readonly users: UserService,
    @Inject(PROPERTY_SCHEMA_REPOSITORY) private readonly repository: PropertySchemaRepositoryPort,
  ) {}

  private async authorizedRole(actorId: string) {
    const role = await this.users.roleWithCapability(actorId, PROPERTY_SCHEMA_MANAGE_CAPABILITY);
    return role === "superadmin" || role === "admin" || role === "manager" ? role : null;
  }

  deprecateAttribute(input: Parameters<PropertySchemaRepositoryPort["deprecateAttribute"]>[0]) {
    const parsed = attributeDefinitionDeprecationSchema.safeParse({
      expectedVersion: input.expectedVersion,
    });
    if (!parsed.success) return Promise.resolve({ status: "invalid-input" } as const);
    return this.repository.deprecateAttribute(input, () => this.authorizedRole(input.actorId));
  }

  updateAttribute(input: Parameters<PropertySchemaRepositoryPort["updateAttribute"]>[0]) {
    const parsed = attributeDefinitionUpdateSchema.safeParse(input.update);
    if (!parsed.success) return Promise.resolve({ status: "invalid-input" } as const);
    return this.repository.updateAttribute(
      { ...input, update: parsed.data },
      () => this.authorizedRole(input.actorId),
      (current) => {
        const candidate = attributeDefinitionInputSchema.safeParse({
          ...parsed.data.snapshot,
          key: current.key,
          dataType: current.dataType,
        });
        if (!candidate.success) return { status: "invalid-input" };
        const previous = attributeDefinitionInputSchema.parse({
          ...attributeDefinitionUpdateSchema.shape.snapshot.strip().parse(current),
          key: current.key,
          dataType: current.dataType,
        });
        const normalize = (value: AttributeDefinitionInput) => ({
          ...value,
          propertyTypeIds: value.propertyTypeIds.map((id) => id.toLowerCase()).sort(),
          options: [...value.options].sort(
            (a, b) => a.sortOrder - b.sortOrder || a.key.localeCompare(b.key),
          ),
        });
        const snapshot = normalize(candidate.data);
        return JSON.stringify(snapshot) === JSON.stringify(normalize(previous))
          ? { status: "unchanged" }
          : { status: "changed", snapshot };
      },
    );
  }

  createAttribute({
    actorId,
    actorSessionId,
    correlationId,
    ...fields
  }: AttributeDefinitionInput & PropertySchemaMutationActor) {
    const parsed = attributeDefinitionInputSchema.safeParse(fields);
    if (!parsed.success) return Promise.resolve({ status: "invalid-input" } as const);
    return this.repository.createAttribute(
      {
        ...parsed.data,
        propertyTypeIds: parsed.data.propertyTypeIds.map((id) => id.toLowerCase()),
        actorId,
        actorSessionId,
        correlationId,
      },
      () => this.authorizedRole(actorId),
    );
  }

  async listAttributes(actorId: string, query: PropertySchemaPage) {
    if (!(await this.authorizedRole(actorId))) return null;
    const { records, totalItems } = await this.repository.listAttributes(query);
    return {
      ...query,
      items: records,
      totalItems,
      totalPages: Math.min(Math.ceil(totalItems / query.pageSize), PROPERTY_SCHEMA_MAX_PAGE),
    };
  }

  createType(input: Parameters<PropertySchemaRepositoryPort["createType"]>[0]) {
    return this.repository.createType(input, () => this.authorizedRole(input.actorId));
  }

  updateType(input: Parameters<PropertySchemaRepositoryPort["updateType"]>[0]) {
    return this.repository.updateType(input, () => this.authorizedRole(input.actorId));
  }

  archiveType(input: Parameters<PropertySchemaRepositoryPort["archiveType"]>[0]) {
    return this.repository.archiveType(input, () => this.authorizedRole(input.actorId));
  }

  async listTypes(actorId: string, query: PropertySchemaPage) {
    if (!(await this.authorizedRole(actorId))) return null;
    const { records, totalItems } = await this.repository.listTypes(query);
    return {
      ...query,
      totalItems,
      totalPages: Math.min(Math.ceil(totalItems / query.pageSize), PROPERTY_SCHEMA_MAX_PAGE),
      items: records.map(({ createdAt, updatedAt, ...type }) => ({
        ...type,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      })),
    };
  }
}
