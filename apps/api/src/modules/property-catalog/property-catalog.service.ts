import { Inject, Injectable } from "@nestjs/common";
import { UserService } from "#api/modules/user/user.service";
import type { CapabilityContext } from "#api/modules/user/interfaces/user-repository.interface";
import {
  PROPERTY_CATALOG_REPOSITORY,
  type PropertyCatalogRepositoryPort,
  type CatalogActor,
  type CatalogPage,
  type PropertyRecord,
} from "./interfaces/property-catalog-repository.interface.js";
import {
  PROPERTY_CODE_GENERATOR,
  type PropertyCodeGeneratorPort,
} from "./interfaces/property-code-generator.interface.js";
import {
  PROPERTY_CATALOG_ROLES,
  PROPERTY_CATALOG_MAX_PAGE,
  PROPERTY_CODE_ATTEMPTS,
} from "./property-catalog.constants.js";
import {
  propertyInputSchema,
  catalogPageSchema,
  catalogPageSizeSchema,
  type PropertyInput,
} from "./schemas/property-catalog.schema.js";

@Injectable()
export class PropertyCatalogService {
  constructor(
    private readonly users: UserService,
    @Inject(PROPERTY_CATALOG_REPOSITORY) private readonly repository: PropertyCatalogRepositoryPort,
    @Inject(PROPERTY_CODE_GENERATOR) private readonly codes: PropertyCodeGeneratorPort,
  ) {}

  private authorizedRole(context: CapabilityContext) {
    const role = this.users.roleFromCapabilityContext(context);
    return role && PROPERTY_CATALOG_ROLES.some((allowed) => allowed === role) ? role : null;
  }
  async createProperty({
    actorId,
    actorSessionId,
    correlationId,
    ...fields
  }: PropertyInput & CatalogActor & { correlationId: string }) {
    const parsed = propertyInputSchema.safeParse(fields);
    if (!parsed.success) return { status: "invalid-input" } as const;
    for (let attempt = 0; attempt < PROPERTY_CODE_ATTEMPTS; attempt++) {
      const result = await this.repository.create(
        { ...parsed.data, actorId, actorSessionId, correlationId, propertyCode: this.codes.next() },
        (context) => this.authorizedRole(context),
        (type) => type.archivedAt === null,
      );
      if (result.status === "duplicate-code") continue;
      if (result.status === "created")
        return { status: "created", record: this.toResponse(result.record) } as const;
      return result;
    }
    return { status: "code-unavailable" } as const;
  }
  async listProperties(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.list(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: {
        ...this.pageEnvelope(page, result.totalItems),
        items: result.records.map((row) => this.toResponse(row)),
      },
    } as const;
  }
  async typeChoices(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.typeChoices(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: { ...this.pageEnvelope(page, result.totalItems), items: result.records },
    } as const;
  }
  private validPage(page: CatalogPage) {
    return (
      catalogPageSchema.safeParse(page.page).success &&
      catalogPageSizeSchema.safeParse(page.pageSize).success
    );
  }
  private pageEnvelope(page: CatalogPage, totalItems: number) {
    return {
      ...page,
      totalItems,
      totalPages: Math.min(Math.ceil(totalItems / page.pageSize), PROPERTY_CATALOG_MAX_PAGE),
    };
  }
  private toResponse({ createdAt, updatedAt, ...record }: PropertyRecord) {
    return { ...record, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
  }
}
