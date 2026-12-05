import { HttpException, HttpStatus } from "@nestjs/common";
import { createHash } from "node:crypto";

interface RequestLimit {
  windowMs: number;
  perKey: number;
  perProcess: number;
  concurrent: number;
}

export class KeyedRequestLimit {
  private windowEndsAt = 0;
  private attempts = 0;
  private inFlight = 0;
  private readonly attemptsByKey = new Map<string, number>();

  constructor(private readonly limit: RequestLimit) {}

  async run<T>(key: string, action: () => Promise<T>): Promise<T> {
    const now = Date.now();
    if (now >= this.windowEndsAt) {
      this.windowEndsAt = now + this.limit.windowMs;
      this.attempts = 0;
      this.attemptsByKey.clear();
    }

    const digest = createHash("sha256").update(key).digest("hex");
    const keyAttempts = this.attemptsByKey.get(digest) ?? 0;
    if (
      keyAttempts >= this.limit.perKey ||
      this.attempts >= this.limit.perProcess ||
      this.inFlight >= this.limit.concurrent
    ) {
      throw new HttpException("Too many requests", HttpStatus.TOO_MANY_REQUESTS);
    }

    this.attemptsByKey.set(digest, keyAttempts + 1);
    this.attempts += 1;
    this.inFlight += 1;
    try {
      return await action();
    } finally {
      this.inFlight -= 1;
    }
  }
}
