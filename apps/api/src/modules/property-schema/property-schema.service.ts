import { Inject, Injectable } from "@nestjs/common";
import { UserService } from "#api/modules/user/user.service";
import {
  PROPERTY_SCHEMA_REPOSITORY,
  type PropertySchemaRepositoryPort,
  type PropertyTypePage,
} from "./interfaces/property-schema-repository.interface.js";
import {
  PROPERTY_SCHEMA_MANAGE_CAPABILITY,
  PROPERTY_TYPE_MAX_PAGE,
} from "./property-schema.constants.js";

@Injectable()
export class PropertySchemaService {
  constructor(
    private readonly users: UserService,
    @Inject(PROPERTY_SCHEMA_REPOSITORY) private readonly types: PropertySchemaRepositoryPort,
  ) {}

  private async authorizedRole(actorId: string) {
    const role = await this.users.roleWithCapability(actorId, PROPERTY_SCHEMA_MANAGE_CAPABILITY);
    return role === "superadmin" || role === "admin" || role === "manager" ? role : null;
  }

  createType(input: Parameters<PropertySchemaRepositoryPort["createType"]>[0]) {
    return this.types.createType(input, () => this.authorizedRole(input.actorId));
  }

  updateType(input: Parameters<PropertySchemaRepositoryPort["updateType"]>[0]) {
    return this.types.updateType(input, () => this.authorizedRole(input.actorId));
  }

  archiveType(input: Parameters<PropertySchemaRepositoryPort["archiveType"]>[0]) {
    return this.types.archiveType(input, () => this.authorizedRole(input.actorId));
  }

  async listTypes(actorId: string, query: PropertyTypePage) {
    if (!(await this.authorizedRole(actorId))) return null;
    const { records, totalItems } = await this.types.listTypes(query);
    return {
      ...query,
      totalItems,
      totalPages: Math.min(Math.ceil(totalItems / query.pageSize), PROPERTY_TYPE_MAX_PAGE),
      items: records.map(({ createdAt, updatedAt, ...type }) => ({
        ...type,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      })),
    };
  }
}
