import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

export function throwCatalogHttpError(status: string): never {
  switch (status) {
    case "invalid-input":
      throw new BadRequestException();
    case "invalid-session":
      throw new UnauthorizedException();
    case "forbidden":
      throw new ForbiddenException();
    case "missing-type":
    case "missing-project":
    case "missing-building":
    case "missing-property":
    case "missing-attribute":
      throw new NotFoundException();
    case "archived-type":
    case "archived-project":
    case "archived-building":
    case "archived-property":
    case "stale-property":
    case "stale-project":
    case "attribute-confirmation-required":
    case "stale-attribute":
    case "inactive-attribute":
    case "inapplicable-attribute":
      throw new ConflictException();
    default:
      throw new ServiceUnavailableException();
  }
}
