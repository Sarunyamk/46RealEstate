import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function privateResponse(status: number) {
  return new NextResponse(null, { status, headers: { "cache-control": "no-store" } });
}

export function isSameOrigin(request: NextRequest) {
  const configuredOrigin = process.env.WEB_ORIGIN;
  const origin = request.headers.get("origin");
  if (configuredOrigin) return origin === configuredOrigin;
  const host = request.headers.get("host");
  if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host)) return false;
  return origin === `http://${host}`;
}

export async function readJsonMutation(request: NextRequest, maximumBytes: number) {
  if (
    request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !==
    "application/json"
  ) {
    return { ok: false, status: 415 } as const;
  }
  let body: unknown;
  try {
    body = await readJsonBody(request, maximumBytes);
  } catch (error) {
    return { ok: false, status: error instanceof RangeError ? 413 : 400 } as const;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400 } as const;
  }
  return { ok: true, body } as const;
}

async function readJsonBody(request: NextRequest, maximumBytes: number): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("Missing body");
  const buffer = new Uint8Array(maximumBytes);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > buffer.byteLength) {
        await reader.cancel();
        throw new RangeError("Request body is too large");
      }
      buffer.set(value, length);
      length += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, length)));
}
