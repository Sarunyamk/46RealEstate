import assert from "node:assert/strict";
import { smokePropertyAttributeAdoptions } from "./smoke-property-attribute-adoptions.mjs";
export async function smokePropertyAttributeWrites({
  web,
  db,
  property,
  fields,
  managerCookie,
  viewerCookie,
  send,
}) {
  const path = `/api/properties/${property.id}/attributes`,
    page = `/th/back-office/properties/${property.id}/attributes`;
  const get = (query = "", cookie = managerCookie) =>
    fetch(web + path + query, { headers: cookie ? { cookie } : {} });
  const patch = (body, extra = {}) =>
    fetch(web + path + (extra.query ?? ""), {
      method: "PATCH",
      headers: {
        origin: extra.origin ?? web,
        cookie: extra.cookie ?? managerCookie,
        "content-type": "application/json",
        ...extra.headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  const set = (index, value) => ({
    operation: "set",
    definitionId: fields[index].id,
    definitionVersionId: fields[index].versionId,
    value,
  });
  const before = await db.property.findUniqueOrThrow({ where: { id: property.id } }),
    stored = await db.propertyAttributeValue.findMany({
      where: { propertyId: property.id },
      orderBy: { id: "asc" },
    }),
    audit = await db.auditEvent.count({ where: { targetId: property.id } });
  const loaded = await get();
  assert.equal(loaded.status, 200);
  assert.match(loaded.headers.get("cache-control"), /no-store/);
  const data = await loaded.json();
  assert.equal(data.propertyVersion, 2);
  assert.equal(data.items.length, 11);
  assert.equal(data.items[0].definitionVersion.version, 1);
  assert.equal(data.items[0].newerVersion.version, 2);
  for (const hidden of ["createdById", "createdByNameId", "labelEn", "provider", "tokenDigest"])
    assert.ok(!JSON.stringify(data).includes(hidden));
  const editHtml = await (
    await fetch(web + page + "?edit=1&pageSize=10", { headers: { cookie: managerCookie } })
  ).text();
  for (const expected of [
    "property-attribute-form",
    "แก้ไขรายละเอียดเพิ่มเติม",
    "บันทึกค่าหน้านี้",
    "attribute-value-0",
    "นำค่าที่บันทึกออก",
    "เพิ่มข้อมูลหัวข้อนี้",
  ])
    assert.ok(editHtml.includes(expected), expected);
  assert.equal((await get("", "")).status, 401);
  assert.equal((await get("", viewerCookie)).status, 403);
  for (const query of ["?page=1&page=2", "?edit=1", "?pageSize=11", "?unexpected=x"])
    assert.equal((await get(query)).status, 400);
  const body = { expectedPropertyVersion: 2, changes: [set(0, "Demo BFF write")] };
  assert.equal((await patch(body, { cookie: "" })).status, 401);
  assert.equal((await patch(body, { cookie: viewerCookie })).status, 403);
  assert.equal((await patch(body, { origin: "https://cross-origin.invalid" })).status, 403);
  assert.equal((await patch(body, { query: "?unexpected=1" })).status, 400);
  assert.equal((await patch(body, { headers: { "content-type": "text/plain" } })).status, 415);
  assert.equal((await patch("{")).status, 400);
  assert.equal((await patch({ ...body, extra: "forged" })).status, 400);
  assert.equal(
    (await patch({ expectedPropertyVersion: 2, changes: [set(1, "x".repeat(100000))] })).status,
    413,
  );
  assert.equal(
    (
      await patch({
        expectedPropertyVersion: 2,
        changes: [set(0, "Must not save"), set(3, "future")],
      })
    ).status,
    400,
  );
  assert.deepEqual(await db.property.findUniqueOrThrow({ where: { id: property.id } }), before);
  assert.deepEqual(
    await db.propertyAttributeValue.findMany({
      where: { propertyId: property.id },
      orderBy: { id: "asc" },
    }),
    stored,
  );
  assert.equal(await db.auditEvent.count({ where: { targetId: property.id } }), audit);
  const changes = [
    set(0, "Demo BFF write"),
    set(1, "1.00"),
    { operation: "clear", definitionId: fields[2].id },
    set(3, "pool"),
    set(4, ["garden"]),
    set(5, "2026-12-06"),
    set(6, ""),
  ];
  const success = await patch({ expectedPropertyVersion: 2, changes });
  assert.equal(success.status, 200);
  assert.equal(await success.text(), "");
  assert.match(success.headers.get("cache-control"), /no-store/);
  const saved = await db.property.findUniqueOrThrow({ where: { id: property.id } });
  assert.equal(saved.version, 3);
  const values = await db.propertyAttributeValue.findMany({
    where: { propertyId: property.id },
    orderBy: { id: "asc" },
  });
  const current = (index) =>
    values.find((value) => value.definitionId === fields[index].id && value.retiredAt === null);
  assert.equal(current(0).definitionVersionId, fields[0].versionId);
  assert.equal(current(0).value, "Demo BFF write");
  assert.equal(current(1).value, "1.00");
  assert.equal(current(2), undefined);
  assert.equal(current(3).value, "pool");
  assert.deepEqual(current(4).value, ["garden"]);
  assert.equal(current(5).value, "2026-12-06");
  for (const index of [6, 7])
    assert.deepEqual(
      current(index),
      stored.find((value) => value.definitionId === fields[index].id),
    );
  assert.equal(current(10), undefined);
  const events = await db.auditEvent.findMany({
    where: { targetId: property.id, action: "property.attributes.updated" },
    orderBy: { occurredAt: "asc" },
  });
  assert.equal(events.length, 2);
  assert.equal(events[1].safeChanges.changes.length, 6);
  assert.ok(!JSON.stringify(events[1].safeChanges).includes("Demo BFF write"));
  assert.equal((await patch(body)).status, 409);
  assert.equal((await patch({ expectedPropertyVersion: 3, changes: [set(1, "1")] })).status, 200);
  assert.deepEqual(await db.property.findUniqueOrThrow({ where: { id: property.id } }), saved);
  assert.deepEqual(
    await db.propertyAttributeValue.findMany({
      where: { propertyId: property.id },
      orderBy: { id: "asc" },
    }),
    values,
  );
  assert.equal(
    (await patch({ expectedPropertyVersion: 3, changes: [set(10, "Demo page two only")] })).status,
    200,
  );
  for (const value of values)
    assert.deepEqual(
      await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: value.id } }),
      value,
    );
  assert.equal((await db.property.findUniqueOrThrow({ where: { id: property.id } })).version, 4);
  const notice = await (
    await fetch(web + page + "?updated=1", { headers: { cookie: managerCookie } })
  ).text();
  assert.match(notice, /บันทึกรายละเอียดเพิ่มเติมแล้ว/);
  console.log("Back Office Property Attribute set/edit/clear BFF and SSR smoke passed");
  await smokePropertyAttributeAdoptions({ db, property, fields, get, patch, send });
}
