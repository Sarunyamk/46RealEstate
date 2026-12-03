import { getApiLiveness } from "../../../../server/api/health";

export async function GET() {
  const alive = await getApiLiveness();
  return Response.json(
    { status: alive ? "ok" : "unavailable" },
    { status: alive ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
