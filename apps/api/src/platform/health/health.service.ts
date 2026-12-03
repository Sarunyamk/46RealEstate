import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { HealthRepository } from "./health.repository.js";

@Injectable()
export class HealthService {
  constructor(private readonly repository: HealthRepository) {}

  getLiveness() {
    return { status: "ok" } as const;
  }

  async getReadiness() {
    if (!(await this.repository.canReachDatabase())) {
      throw new ServiceUnavailableException();
    }
    return { status: "ready" } as const;
  }
}
