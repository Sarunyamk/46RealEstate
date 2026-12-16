import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { smokePropertyAttributeWrites } from "./smoke-property-attribute-writes.mjs";
import { smokePropertyTypeImpact } from "./smoke-property-type-impact.mjs";

export async function smokePropertyAttributes({
  api,
  web,
  adminCookie,
  managerCookie,
  viewerCookie,
  managerEmail,
  db,
}) {
  const headers = (cookie) => ({
    authorization: "Bearer " + cookie.slice(cookie.indexOf("=") + 1),
    "content-type": "application/json",
  });
  async function send(path, body, cookie = adminCookie, status = 201, method = "POST") {
    const response = await fetch(api + "/api/v1/admin" + path, {
      method,
      headers: headers(cookie),
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, "Attribute view fixture " + path);
    return status === 204 ? null : response.json();
  }
  const type = await send("/property-types", {
    key: "attribute-view-" + randomUUID(),
    group: "RESIDENTIAL",
    nameTh: "Demo ประเภทตรวจหน้าอ่านค่า",
    nameEn: "Demo attribute read view",
  });
  const property = await send(
    "/properties",
    { internalName: "Demo private attribute read page", propertyTypeId: type.id },
    managerCookie,
  );
  const path = `/th/back-office/properties/${property.id}/attributes`;
  const read = (suffix = "", cookie = managerCookie) =>
    fetch(web + path + suffix, { headers: cookie ? { cookie } : {}, redirect: "manual" });
  const empty = await (await read()).text();
  assert.match(empty, /ยังไม่มีหัวข้อเพิ่มเติมสำหรับทรัพย์นี้/);
  const values = [
    "Demo <script>attribute escaped</script>\nsecond line",
    "999999999999.123456",
    false,
    "garden",
    ["pool", "garden"],
    "2026-12-05",
    "",
    [],
  ];
  const dataTypes = [
    "TEXT",
    "NUMBER",
    "BOOLEAN",
    "SINGLE_SELECT",
    "MULTI_SELECT",
    "DATE",
    "TEXT",
    "MULTI_SELECT",
    "TEXT",
    "TEXT",
    "TEXT",
  ];
  const fields = [];
  for (const [index, dataType] of dataTypes.entries()) {
    const selected = dataType.includes("SELECT");
    const input = {
      key: "attribute-view-" + randomUUID(),
      dataType,
      labelTh: "Demo หัวข้ออ่านค่า " + index,
      labelEn: "EN-PRIVATE-METADATA-" + index,
      propertyTypeIds: [type.id],
      sortOrder: index,
      isRequired: index === 8,
      ...(selected
        ? {
            options: [
              { key: "garden", labelTh: "Demo สวนเดิม", labelEn: "Demo garden" },
              { key: "pool", labelTh: "Demo สระเดิม", labelEn: "Demo pool" },
            ],
          }
        : {}),
    };
    const field = await send("/attribute-definitions", input);
    fields.push({ ...field, input });
  }
  await send(
    `/properties/${property.id}/attributes`,
    {
      expectedPropertyVersion: 1,
      changes: fields.slice(0, 8).map((field, index) => ({
        operation: "set",
        definitionId: field.id,
        definitionVersionId: field.versionId,
        value: values[index],
      })),
    },
    managerCookie,
    200,
    "PATCH",
  );
  for (const index of [0, 3]) {
    const { input } = fields[index];
    const { key: _key, dataType: _type, ...snapshot } = input;
    await send(
      `/attribute-definitions/${fields[index].id}`,
      {
        expectedVersion: 1,
        snapshot: {
          ...snapshot,
          labelTh: "FUTURE-LABEL-NOT-DISPLAYED",
          ...(index === 3
            ? {
                options: [
                  { key: "future", labelTh: "FUTURE-OPTION-NOT-DISPLAYED", labelEn: "Future" },
                ],
              }
            : {}),
        },
      },
      adminCookie,
      200,
      "PUT",
    );
  }
  await send(
    `/attribute-definitions/${fields[2].id}/deprecate`,
    { expectedVersion: 1 },
    adminCookie,
    204,
  );
  const manager = await db.internalUser.findUniqueOrThrow({ where: { email: managerEmail } });
  const grantWhere = {
    userId_capabilityKey: { userId: manager.id, capabilityKey: "property.schema.manage" },
  };
  const previous = await db.userGrant.findUnique({ where: grantWhere });
  await db.userGrant.upsert({
    where: grantWhere,
    create: { userId: manager.id, capabilityKey: "property.schema.manage", effect: "DENY" },
    update: { effect: "DENY" },
  });
  const before = await db.property.findUniqueOrThrow({ where: { id: property.id } }),
    stored = await db.propertyAttributeValue.findMany({
      where: { propertyId: property.id },
      orderBy: { id: "asc" },
    }),
    auditCount = await db.auditEvent.count({ where: { targetId: property.id } });
  try {
    const response = await read("?pageSize=10");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    const html = await response.text();
    for (const expected of [
      "รายละเอียดเพิ่มเติมของทรัพย์",
      "999999999999.123456",
      "ไม่ใช่",
      "Demo สวนเดิม",
      "Demo สระเดิม",
      "บันทึกเป็นข้อความว่าง",
      "ไม่ได้เลือกตัวเลือก (บันทึกแล้ว)",
      "ยังไม่ระบุข้อมูล",
      "หัวข้อเลิกใช้แล้ว",
      "มีหัวข้อเวอร์ชันใหม่",
      "จำเป็นก่อนเผยแพร่",
      'data-slot="skeleton"',
      "กำลังโหลดรายละเอียดเพิ่มเติม",
      "หน้า 1 จาก 2",
    ])
      assert.ok(html.includes(expected), "Expected attribute view: " + expected);
    assert.match(html, /name="robots"[^>]*noindex/);
    for (const hidden of [
      "EN-PRIVATE-METADATA",
      "FUTURE-LABEL-NOT-DISPLAYED",
      "FUTURE-OPTION-NOT-DISPLAYED",
      "<script>attribute escaped</script>",
      "tokenDigest",
      "createdById",
      "definitionVersionId",
      "propertyTypeIds",
    ])
      assert.ok(!html.includes(hidden), "Unexpected private/unused metadata: " + hidden);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<[^>]*>/g, "");
    assert.doesNotMatch(
      visible,
      /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
    );
    assert.match(await (await read("?page=2&pageSize=10")).text(), /Demo หัวข้ออ่านค่า 10/);
    for (const query of ["?page=0", "?pageSize=11", "?page=1&page=2", "?unexpected=x"])
      assert.match(await (await read(query)).text(), /ตัวเลือกหน้ารายการไม่ถูกต้อง/);
    const overflow = await read("?page=1000&pageSize=10");
    if (overflow.status === 307) assert.ok(overflow.headers.get("location").includes("page=2"));
    else assert.match(await overflow.text(), /http-equiv="refresh"[^>]*page=2/);
    const guest = await read("", "");
    const guestText = await guest.text();
    assert.ok([200, 307].includes(guest.status));
    assert.ok(
      guest.headers.get("location")?.includes("sign-in") ||
        guestText.includes("/th/back-office/sign-in"),
    );
    assert.ok(!guestText.includes("Demo private attribute read page"));
    const denied = await (await read("", viewerCookie)).text();
    assert.match(denied, /ไม่มีสิทธิ์ดูรายละเอียดเพิ่มเติม/);
    assert.ok(!denied.includes("Demo private attribute read page"));
    assert.match(
      await (
        await fetch(web + path.replace(property.id, randomUUID()), {
          headers: { cookie: managerCookie },
        })
      ).text(),
      /ไม่พบทรัพย์นี้/,
    );
    assert.match(
      await (
        await fetch(web + path.replace(property.id, "bad"), { headers: { cookie: managerCookie } })
      ).text(),
      /ไม่พบทรัพย์นี้/,
    );
    assert.equal(
      (await fetch(web + path.replace("/th/", "/en/"), { redirect: "manual" })).status,
      308,
    );
    assert.deepEqual(await db.property.findUniqueOrThrow({ where: { id: property.id } }), before);
    assert.deepEqual(
      await db.propertyAttributeValue.findMany({
        where: { propertyId: property.id },
        orderBy: { id: "asc" },
      }),
      stored,
    );
    assert.equal(await db.auditEvent.count({ where: { targetId: property.id } }), auditCount);
    await smokePropertyAttributeWrites({
      web,
      db,
      property,
      fields,
      managerCookie,
      viewerCookie,
      send,
    });
  } finally {
    if (previous)
      await db.userGrant.update({ where: grantWhere, data: { effect: previous.effect } });
    else await db.userGrant.delete({ where: grantWhere });
  }
  await db.property.update({ where: { id: property.id }, data: { archivedAt: new Date() } });
  assert.match(await (await read()).text(), /ไม่พบทรัพย์นี้/);
  await smokePropertyTypeImpact({ web, db, send, managerCookie, viewerCookie });
  console.log("Back Office Property Attribute read-only SSR smoke passed");
}
