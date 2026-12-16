import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function smokePropertyTypeImpact({ web, db, send, managerCookie, viewerCookie }) {
  const type = (name) =>
    send("/property-types", {
      key: "impact-ui-" + randomUUID(),
      group: "RESIDENTIAL",
      nameTh: "Demo " + name,
      nameEn: "Demo " + name,
    });
  const source = await type("source"),
    target = await type("target");
  const property = await send(
    "/properties",
    { internalName: "Demo type impact BFF", propertyTypeId: source.id },
    managerCookie,
  );
  const fields = [];
  for (let index = 0; index < 12; index++)
    fields.push(
      await send("/attribute-definitions", {
        key: "impact-ui-" + randomUUID(),
        dataType: "BOOLEAN",
        labelTh: "Demo saved heading " + index,
        labelEn: "PRIVATE-EN-HEADING",
        propertyTypeIds: index === 11 ? [source.id, target.id] : [source.id],
        sortOrder: index,
      }),
    );
  await send(
    `/properties/${property.id}/attributes`,
    {
      expectedPropertyVersion: 1,
      changes: fields.map((field) => ({
        operation: "set",
        definitionId: field.id,
        definitionVersionId: field.versionId,
        value: false,
      })),
    },
    managerCookie,
    200,
    "PATCH",
  );
  // Latest applicability must not reinterpret the first saved-version value.
  await send(
    `/attribute-definitions/${fields[0].id}`,
    {
      expectedVersion: 1,
      snapshot: {
        labelTh: "Demo future heading",
        labelEn: "PRIVATE-FUTURE",
        propertyTypeIds: [target.id],
        sortOrder: 0,
      },
    },
    undefined,
    200,
    "PUT",
  );
  await send(
    `/attribute-definitions/${fields[1].id}/deprecate`,
    { expectedVersion: 1 },
    undefined,
    204,
  );
  const endpoint = `/api/properties/${property.id}`,
    body = { expectedPropertyVersion: 2, targetPropertyTypeId: target.id };
  const request = (path, payload, extra = {}) =>
    fetch(web + path, {
      method: extra.method ?? "POST",
      headers: {
        cookie: extra.cookie ?? managerCookie,
        origin: extra.origin ?? web,
        "content-type": extra.contentType ?? "application/json",
      },
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
    });
  const preview = (payload = body, extra = {}) =>
    request(endpoint + "/type-change-preview" + (extra.query ?? ""), payload, extra);
  const snapshot = async () => ({
    property: await db.property.findUniqueOrThrow({ where: { id: property.id } }),
    values: await db.propertyAttributeValue.findMany({
      where: { propertyId: property.id },
      orderBy: { id: "asc" },
    }),
    events: await db.auditEvent.findMany({
      where: { targetId: property.id },
      orderBy: { id: "asc" },
    }),
  });
  const before = await snapshot();
  assert.equal((await preview(body, { cookie: "" })).status, 401);
  assert.equal((await preview(body, { cookie: viewerCookie })).status, 403);
  assert.equal((await preview(body, { origin: "https://cross-origin.invalid" })).status, 403);
  assert.equal((await preview(body, { contentType: "text/plain" })).status, 415);
  assert.equal((await preview("{")).status, 400);
  assert.equal((await preview({ ...body, forged: true })).status, 400);
  assert.equal((await preview("x".repeat(5000))).status, 413);
  assert.equal((await preview({ ...body, expectedPropertyVersion: 1 })).status, 409);
  for (const query of ["?page=1&page=2", "?unexpected=1", "?pageSize=11"])
    assert.equal((await preview(body, { query })).status, 400);
  const response = await preview(body, { query: "?pageSize=10" });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  const first = await response.json();
  assert.equal(first.totalItems, 11);
  assert.equal(first.items.length, 10);
  assert.equal(first.totalPages, 2);
  assert.equal(first.items[0].labelTh, "Demo saved heading 0");
  assert.equal(first.items[0].version, 1);
  for (const secret of [
    "valueId",
    "definitionId",
    "definitionVersionId",
    "labelEn",
    "nameEn",
    "PRIVATE-EN",
    "Demo future heading",
    '"value":',
  ])
    assert(!JSON.stringify(first).includes(secret), secret);
  const second = await (await preview(body, { query: "?page=2&pageSize=10" })).json();
  assert.equal(second.page, 2);
  assert.equal(second.items.length, 1);
  assert.equal(second.confirmationKey, first.confirmationKey);
  assert.deepEqual(await snapshot(), before);
  const core = {
    internalName: "Demo confirmed type change",
    propertyTypeId: target.id,
    areaSqm: null,
    legacyReference: null,
    directProjectId: null,
    buildingId: null,
    bedrooms: 0,
    bathrooms: null,
    floorLabel: null,
  };
  const update = (snapshot, key, expectedVersion = 2) =>
    request(
      endpoint,
      { expectedVersion, snapshot, ...(key ? { attributeRetirementConfirmation: key } : {}) },
      { method: "PUT" },
    );
  assert.equal((await update(core)).status, 409);
  assert.equal((await update(core, "0".repeat(64))).status, 409);
  assert.equal((await update({ ...core, internalName: "" }, first.confirmationKey)).status, 400);
  assert.deepEqual(await snapshot(), before);
  assert.equal((await update(core, first.confirmationKey)).status, 200);
  const after = await snapshot();
  assert.equal(after.property.version, 3);
  assert.equal(after.property.propertyTypeId, target.id);
  assert.equal(after.events.length, before.events.length + 1);
  assert.equal(after.values.filter((value) => value.retiredAt).length, 11);
  assert.deepEqual(
    after.values.find((value) => value.retiredAt === null),
    before.values.find((value) => value.definitionId === fields[11].id),
  );
  assert.equal((await update(core, first.confirmationKey)).status, 409);
  assert.deepEqual(await snapshot(), after);
  const back = await (
    await preview({ expectedPropertyVersion: 3, targetPropertyTypeId: source.id })
  ).json();
  assert.equal(back.requiresConfirmation, false);
  assert.equal(back.confirmationKey, null);
  assert.equal((await update({ ...core, propertyTypeId: source.id }, undefined, 3)).status, 200);
  const returned = await snapshot();
  assert.equal(returned.property.version, 4);
  assert.deepEqual(
    returned.values,
    after.values,
    "Changing Type back must not restore retired values",
  );
  console.log(
    "Back Office Type-change preview/confirmed PUT: private boundary, saved metadata, paging, read-only preview, atomic retirement and no-impact change-back smoke passed",
  );
}
