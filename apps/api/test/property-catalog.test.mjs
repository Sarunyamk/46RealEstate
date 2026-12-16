import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PropertyCatalogService } from "../dist/modules/property-catalog/property-catalog.service.js";
import { PROPERTY_CODE_GENERATOR } from "../dist/modules/property-catalog/interfaces/property-code-generator.interface.js";
import { CATALOG_CODE_ATTEMPTS } from "../dist/modules/property-catalog/property-catalog.constants.js";
import { PropertySchemaService } from "../dist/modules/property-schema/property-schema.service.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

const capability = "property.catalog.manage",
  schemaCapability = "property.schema.manage",
  password = "Catalog fixture password for HTTP";
describe.skipIf(!process.env.TEST_DATABASE_URL)("Property Catalog HTTP", () => {
  let app, db, auth, catalog, schema, codes, base, hash, type;
  const actors = {},
    tokens = {};
  async function account(key, role = "manager", status = "ACTIVE") {
    const record = await db.internalUser.create({
      data: {
        displayName: "Catalog " + key,
        email: randomUUID() + "@example.test",
        roleId: (await ensureInternalRole(db, role)).id,
        status,
        passwordHash: status === "INVITED" ? null : hash,
      },
    });
    actors[key] = record;
    if (status === "ACTIVE")
      tokens[key] = (await auth.login({ email: record.email, password })).token;
    return record;
  }
  async function grant(key, effect, permission = capability) {
    return db.userGrant.upsert({
      where: { userId_capabilityKey: { userId: actors[key].id, capabilityKey: permission } },
      create: { userId: actors[key].id, capabilityKey: permission, effect },
      update: { effect },
    });
  }
  async function createType() {
    return db.propertyType.create({
      data: {
        key: "fixture-" + randomUUID(),
        group: "RESIDENTIAL",
        nameTh: "Demo ประเภท Catalog",
        nameEn: "Demo Catalog type",
        createdById: actors.admin.id,
      },
    });
  }
  async function provision() {
    const sql = readFileSync(
      new URL(
        "../prisma/migrations/20261214050000_property_catalog_capability/migration.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await db.$transaction(async (tx) => {
      for (const statement of sql
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s && s !== "BEGIN" && s !== "COMMIT"))
        await tx.$executeRawUnsafe(statement);
    });
  }
  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    base = await app.getUrl();
    db = app.get(PrismaService).client;
    auth = app.get(AuthService);
    catalog = app.get(PropertyCatalogService);
    schema = app.get(PropertySchemaService);
    codes = app.get(PROPERTY_CODE_GENERATOR);
    hash = await app.get(PASSWORD_HASHER).hash(password);
    for (const role of ["superadmin", "admin", "manager", "agent"])
      await ensureInternalRole(db, role);
    await provision();
    for (const role of ["superadmin", "admin", "manager", "agent"]) await account(role, role);
    await grant("agent", "ALLOW");
    await grant("manager", "DENY", schemaCapability);
    await grant("superadmin", "ALLOW", schemaCapability);
    await account("denied");
    await grant("denied", "DENY");
    await account("other", "catalog-other-" + randomUUID());
    await grant("other", "ALLOW");
    type = await createType();
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
    vi.unstubAllEnvs();
  });
  const body = (extra = {}) => ({
    internalName: " Demo ทรัพย์รับฝากเดี่ยว ",
    propertyTypeId: type.id,
    ...extra,
  });
  function request(key, input, query = "", path = "/api/v1/admin/properties") {
    return fetch(base + path + query, {
      method: input === undefined ? "GET" : "POST",
      headers: {
        "content-type": "application/json",
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
      },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
  }
  const choices = (key) =>
    request(key, undefined, "", "/api/v1/admin/properties/property-type-choices");
  const actorInput = async (key) => ({
    actorId: actors[key].id,
    actorSessionId: (await auth.getSession(tokens[key])).id,
    correlationId: randomUUID(),
  });

  const attributes = (id, key = "admin", query = "") =>
    request(key, undefined, query, `/api/v1/admin/properties/${id}/attributes`);
  const setAttribute = (field, value, versionId = field.version.id) => ({
    operation: "set",
    definitionId: field.definition.id,
    definitionVersionId: versionId,
    value,
  });
  const clearAttribute = (field) => ({ operation: "clear", definitionId: field.definition.id });
  const adoptAttribute = (field, versionId, value) => ({
    ...setAttribute(field, value, versionId),
    operation: "adopt",
  });
  const writeAttributes = (id, expectedPropertyVersion, changes, key = "admin", extra = {}) =>
    fetch(base + `/api/v1/admin/properties/${id}/attributes` + (extra.query ?? ""), {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
        ...extra.headers,
      },
      body: JSON.stringify(extra.body ?? { expectedPropertyVersion, changes }),
    });
  const currentAttributeRows = (id) =>
    db.propertyAttributeValue.findMany({ where: { propertyId: id }, orderBy: { id: "asc" } });

  const typeChangePreview = (
    id,
    targetPropertyTypeId,
    expectedPropertyVersion = 1,
    key = "admin",
    query = "",
  ) =>
    request(
      key,
      { targetPropertyTypeId, expectedPropertyVersion },
      query,
      `/api/v1/admin/properties/${id}/type-change-preview`,
    );

  async function confirmedTypeChange(row, targetId, extra = {}) {
    const response = await typeChangePreview(row.id, targetId, row.version);
    expect(response.status).toBe(200);
    const preview = await response.json();
    return {
      expectedVersion: row.version,
      snapshot: snapshot(row, { propertyTypeId: targetId }),
      ...(preview.confirmationKey
        ? { attributeRetirementConfirmation: preview.confirmationKey }
        : {}),
      ...extra,
    };
  }

  test("confirms full-set retirement from any preview page with one Property version/Audit and no automatic restoration", async () => {
    const own = await createType(),
      target = await createType();
    let row = await draft({
      propertyTypeId: own.id,
      bedrooms: 0,
      bathrooms: 1,
      floorLabel: "M",
      areaSqm: "67.123456",
    });
    const fields = [];
    for (let i = 0; i < 11; i++) {
      const field = await attributeField(own.id, "TEXT", { sortOrder: i });
      await savedAttribute(row, field, "PRIVATE-CONFIRMED-VALUE-" + i);
      fields.push(field);
    }
    const shared = await attributeField(own.id, "BOOLEAN", {
      propertyTypes: { create: [{ propertyTypeId: own.id }, { propertyTypeId: target.id }] },
    });
    const compatible = await savedAttribute(row, shared, false);
    await db.attributeDefinition.update({
      where: { id: fields[0].definition.id },
      data: { deprecatedAt: new Date() },
    });
    await attributeVersion(fields[1].definition.id, target.id, "TEXT", { version: 2 });
    await attributeVersion(shared.definition.id, own.id, "BOOLEAN", { version: 2 });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const oldValues = await currentAttributeRows(row.id),
      parents = {
        types: await db.propertyType.findMany({
          where: { id: { in: [own.id, target.id] } },
          orderBy: { id: "asc" },
        }),
        definitions: await db.attributeDefinition.findMany({
          where: { id: { in: fields.map((field) => field.definition.id) } },
          orderBy: { id: "asc" },
        }),
      };
    const preview = await (
      await typeChangePreview(row.id, target.id, 1, "manager", "?page=2&pageSize=10")
    ).json();
    expect(preview.items).toHaveLength(1);
    expect(preview.totalItems).toBe(11);
    const response = await putProperty(
      row.id,
      {
        expectedVersion: 1,
        snapshot: snapshot(row, { propertyTypeId: target.id }),
        attributeRetirementConfirmation: preview.confirmationKey,
      },
      "manager",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    row = await response.json();
    expect(row.version).toBe(2);
    expect(row.propertyType.id).toBe(target.id);
    const after = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(after).toEqual({
      ...before,
      propertyTypeId: target.id,
      version: 2,
      updatedAt: new Date(row.updatedAt),
    });
    const values = await currentAttributeRows(row.id);
    expect(values).toHaveLength(12);
    for (const value of oldValues)
      expect(values.find((item) => item.id === value.id)).toEqual(
        value.id === compatible.id
          ? value
          : { ...value, retiredAt: after.updatedAt, updatedAt: after.updatedAt },
      );
    const audits = await db.auditEvent.findMany({
      where: { targetId: row.id, action: "property.updated" },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({
      actorId: actors.manager.id,
      occurredAt: after.updatedAt,
      safeChanges: {
        fromVersion: 1,
        toVersion: 2,
        changedFields: ["propertyTypeId"],
        attributeRetirement: {
          confirmationKey: preview.confirmationKey,
          count: 11,
          valueIds: oldValues
            .filter((value) => value.id !== compatible.id)
            .map((value) => value.id)
            .sort(),
        },
      },
    });
    expect(JSON.stringify(audits[0].safeChanges)).not.toContain("PRIVATE");
    expect(JSON.stringify(audits[0].safeChanges)).not.toContain("Demo หัวข้อ");
    expect(
      await db.propertyType.findMany({
        where: { id: { in: [own.id, target.id] } },
        orderBy: { id: "asc" },
      }),
    ).toEqual(parents.types);
    expect(
      await db.attributeDefinition.findMany({
        where: { id: { in: fields.map((field) => field.definition.id) } },
        orderBy: { id: "asc" },
      }),
    ).toEqual(parents.definitions);
    expect(
      (await (await attributes(row.id)).json()).items.find(
        (item) => item.definitionId === shared.definition.id,
      ).currentValue.value,
    ).toBe(false);
    const back = await putProperty(row.id, {
      expectedVersion: 2,
      snapshot: snapshot(row, { propertyTypeId: own.id }),
    });
    expect(back.status).toBe(200);
    row = await back.json();
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const returned = await (await attributes(row.id)).json();
    expect(
      returned.items
        .filter((item) => fields.some((field) => field.definition.id === item.definitionId))
        .every((item) => item.currentValue === null),
    ).toBe(true);
    expect(
      (await putProperty(row.id, { expectedVersion: 3, snapshot: snapshot(row) })).status,
    ).toBe(200);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(2);
  });

  test("rejects missing/forged/cross-property/cross-target and unsolicited confirmations without writes", async () => {
    const own = await createType(),
      target = await createType(),
      otherTarget = await createType();
    const row = await draft({ propertyTypeId: own.id }),
      other = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE");
    await savedAttribute(other, field, "PRIVATE");
    const valid = await confirmedTypeChange(row, target.id);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    const audits = await db.auditEvent.count({ where: { targetId: row.id } });
    for (const input of [
      { ...valid, attributeRetirementConfirmation: undefined },
      { ...valid, attributeRetirementConfirmation: "0".repeat(64) },
      { ...(await confirmedTypeChange(other, target.id)), snapshot: valid.snapshot },
      { ...valid, snapshot: snapshot(row, { propertyTypeId: otherTarget.id }) },
      { ...valid, snapshot: snapshot(row) },
    ])
      expect((await putProperty(row.id, input)).status).toBe(409);
    for (const confirmation of [
      true,
      null,
      "bad",
      "A".repeat(64),
      { confirmationKey: valid.attributeRetirementConfirmation },
    ])
      expect(
        (await putProperty(row.id, { ...valid, attributeRetirementConfirmation: confirmation }))
          .status,
      ).toBe(400);
    expect(
      (
        await putProperty(row.id, {
          ...valid,
          confirmationKey: valid.attributeRetirementConfirmation,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await putProperty(row.id, {
          ...valid,
          snapshot: snapshot(row, { propertyTypeId: randomUUID() }),
        })
      ).status,
    ).toBe(404);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(audits);
  });

  test("recomputes confirmation after Property/value or target metadata changes, requiring explicit fresh review", async () => {
    const own = await createType(),
      target = await createType();
    let row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE-OLD");
    const original = await confirmedTypeChange(row, target.id);
    expect((await writeAttributes(row.id, 1, [setAttribute(field, "PRIVATE-NEW")])).status).toBe(
      200,
    );
    row = await (await propertyDetail(row.id)).json();
    const values = await currentAttributeRows(row.id);
    expect((await putProperty(row.id, original)).status).toBe(409);
    expect((await putProperty(row.id, { ...original, expectedVersion: 2 })).status).toBe(409);
    const fresh = await confirmedTypeChange(row, target.id),
      previousType = await db.propertyType.findUniqueOrThrow({ where: { id: target.id } });
    await db.propertyType.update({
      where: { id: target.id },
      data: { nameEn: "Demo changed label", updatedAt: previousType.updatedAt },
    });
    expect((await putProperty(row.id, fresh)).status).toBe(409);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const final = await confirmedTypeChange(row, target.id);
    expect((await putProperty(row.id, final)).status).toBe(200);
    expect((await putProperty(row.id, final)).status).toBe(409); // Lost-response retries must read current state.
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(1);
  });

  test("retires nothing for invalid context, archived targets/subjects or exhausted versions", async () => {
    const own = await createType(),
      target = await createType();
    const row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE");
    const valid = await confirmedTypeChange(row, target.id),
      values = await currentAttributeRows(row.id);
    expect(
      (
        await putProperty(row.id, {
          ...valid,
          snapshot: { ...valid.snapshot, directProjectId: randomUUID() },
        })
      ).status,
    ).toBe(404);
    await db.propertyType.update({ where: { id: target.id }, data: { archivedAt: new Date() } });
    expect((await putProperty(row.id, valid)).status).toBe(409);
    const active = await createType();
    const activeInput = await confirmedTypeChange(row, active.id);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    expect((await putProperty(row.id, activeInput)).status).toBe(409);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const maximum = await draft({ propertyTypeId: own.id });
    await savedAttribute(maximum, field, "PRIVATE-MAX");
    await db.property.update({ where: { id: maximum.id }, data: { version: 2147483647 } });
    const detail = await (await propertyDetail(maximum.id)).json(),
      maxValues = await currentAttributeRows(maximum.id);
    expect(
      (await putProperty(maximum.id, await confirmedTypeChange(detail, active.id))).status,
    ).toBe(503);
    expect(await currentAttributeRows(maximum.id)).toEqual(maxValues);
    expect(
      await db.auditEvent.count({
        where: { targetId: { in: [row.id, maximum.id] }, action: "property.updated" },
      }),
    ).toBe(0);
  });

  test("rolls retirement and Property back when Audit or locked write counts fail", async () => {
    const own = await createType(),
      target = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE-ROLLBACK");
    const input = {
      ...(await confirmedTypeChange(row, target.id)),
      ...(await actorInput("admin")),
      propertyId: row.id,
    };
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id),
      count = await db.auditEvent.count({ where: { targetId: row.id } });
    await expect(catalog.updateProperty({ ...input, correlationId: "invalid" })).rejects.toThrow();
    for (const delegate of ["propertyAttributeValue", "property"]) {
      const transaction = db.$transaction.bind(db);
      const spy = vi.spyOn(db, "$transaction").mockImplementationOnce((action, options) =>
        transaction(async (tx) => {
          const update = tx[delegate].updateMany.bind(tx[delegate]);
          const local = vi
            .spyOn(tx[delegate], "updateMany")
            .mockImplementationOnce(async (...args) => {
              await update(...args);
              return { count: 0 };
            });
          try {
            return await action(tx);
          } finally {
            local.mockRestore();
          }
        }, options),
      );
      try {
        await expect(catalog.updateProperty(input)).rejects.toThrow("Locked");
      } finally {
        spy.mockRestore();
      }
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
      expect(await currentAttributeRows(row.id)).toEqual(values);
      expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(count);
    }
  });

  test("serializes confirmed changes against competing confirmations and value writers", async () => {
    for (const competitor of ["confirm", "value"]) {
      const own = await createType(),
        target = await createType(),
        row = await draft({ propertyTypeId: own.id });
      const field = await attributeField(own.id);
      await savedAttribute(row, field, "PRIVATE-COMPETING");
      const input = await confirmedTypeChange(row, target.id);
      const responses = await Promise.all([
        putProperty(row.id, input),
        competitor === "confirm"
          ? putProperty(row.id, input, "manager")
          : writeAttributes(row.id, 1, [setAttribute(field, "PRIVATE-WINNER")], "manager"),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
      const final = await db.property.findUniqueOrThrow({ where: { id: row.id } });
      expect(final.version).toBe(2);
      const events = await db.auditEvent.findMany({
        where: {
          targetId: row.id,
          action: { in: ["property.updated", "property.attributes.updated"] },
        },
      });
      expect(events).toHaveLength(1);
      const active = (await currentAttributeRows(row.id)).filter(
        (value) => value.retiredAt === null,
      );
      if (final.propertyTypeId === target.id) {
        expect(active).toEqual([]);
        expect(events[0].action).toBe("property.updated");
      } else {
        expect(final.propertyTypeId).toBe(own.id);
        expect(active).toHaveLength(1);
        expect(active[0].value).toBe("PRIVATE-WINNER");
      }
    }
  });

  test("locks target metadata before recomputing a confirmation after a concurrent rename", async () => {
    const own = await createType(),
      target = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE-TARGET-LOCK");
    const input = await confirmedTypeChange(row, target.id),
      values = await currentAttributeRows(row.id);
    let release, signal;
    const gate = new Promise((resolve) => {
        release = resolve;
      }),
      ready = new Promise((resolve) => {
        signal = resolve;
      });
    const holding = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM property_types WHERE id=${target.id}::uuid FOR UPDATE`;
      signal();
      await gate;
      await tx.propertyType.update({
        where: { id: target.id },
        data: { nameTh: "Demo เปลี่ยนขณะรอ lock" },
      });
    });
    await ready;
    const response = putProperty(row.id, input);
    let waited = false;
    try {
      for (let i = 0; i < 80; i++) {
        const [{ waiting }] = await db.$queryRaw`SELECT EXISTS (SELECT 1 FROM pg_stat_activity
          WHERE wait_event_type='Lock' AND query LIKE '%property_types%' AND query LIKE '%FOR SHARE%') AS waiting`;
        if (waiting) {
          waited = true;
          break;
        }
        await setTimeout(20);
      }
    } finally {
      release();
      await holding;
    }
    expect((await response).status).toBe(409);
    expect(waited).toBe(true);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect((await db.property.findUniqueOrThrow({ where: { id: row.id } })).version).toBe(1);
    expect((await putProperty(row.id, await confirmedTypeChange(row, target.id))).status).toBe(200);
  });

  test("rechecks authorization before confirmed retirement after HTTP guards", async () => {
    const own = await createType(),
      target = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE-AUTH");
    const input = await confirmedTypeChange(row, target.id),
      values = await currentAttributeRows(row.id);
    for (const key of [null, "agent", "other", "denied"])
      expect((await putProperty(row.id, input, key)).status).toBe(key ? 403 : 401);
    for (const mode of ["deny", "revoked"]) {
      const key = "type-change-live-" + mode;
      await account(key);
      const get = auth.getSession.bind(auth),
        session = await get(tokens[key]);
      const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (...args) => {
        const result = await get(...args);
        if (mode === "deny") await grant(key, "DENY");
        else
          await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        return result;
      });
      try {
        expect((await putProperty(row.id, input, key)).status).toBe(mode === "deny" ? 403 : 401);
      } finally {
        spy.mockRestore();
      }
    }
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect((await db.property.findUniqueOrThrow({ where: { id: row.id } })).version).toBe(1);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(0);
  });

  test("previews saved-version impact labels without values, persistence or Schema edit rights", async () => {
    const own = await createType(),
      target = await createType();
    const row = await draft({
      propertyTypeId: own.id,
      internalName: "PRIVATE-SUBJECT",
      legacyReference: "PRIVATE-LEGACY",
    });
    const affected = await attributeField(own.id),
      compatible = await attributeField(own.id, "BOOLEAN", {
        propertyTypes: { create: [{ propertyTypeId: own.id }, { propertyTypeId: target.id }] },
      });
    await savedAttribute(row, affected, "PRIVATE-VALUE");
    await savedAttribute(row, compatible, false);
    // A latest snapshot that supports the target cannot change saved-version applicability.
    await attributeVersion(affected.definition.id, target.id, "TEXT", {
      version: 2,
      labelTh: "Demo หัวข้อใหม่",
    });
    // Conversely the compatible saved snapshot remains applicable after latest removes the target.
    await attributeVersion(compatible.definition.id, own.id, "BOOLEAN", { version: 2 });
    await db.attributeDefinition.update({
      where: { id: affected.definition.id },
      data: { deprecatedAt: new Date() },
    });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    const audits = await db.auditEvent.count({ where: { targetId: row.id } });
    let first;
    for (const key of ["admin", "superadmin", "manager"]) {
      const response = await typeChangePreview(
        row.id.toUpperCase(),
        target.id.toUpperCase(),
        1,
        key,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toContain("no-store");
      const json = await response.json();
      expect(json).toMatchObject({
        propertyId: row.id,
        propertyVersion: 1,
        requiresConfirmation: true,
        totalItems: 1,
        totalPages: 1,
        targetPropertyType: { id: target.id, nameTh: target.nameTh, archived: false },
        items: [
          {
            definitionId: affected.definition.id,
            definitionVersionId: affected.version.id,
            labelTh: "Demo หัวข้อเดิม",
            version: 1,
          },
        ],
      });
      expect(json.confirmationKey).toMatch(/^[a-f0-9]{64}$/);
      first ??= json.confirmationKey;
      expect(json.confirmationKey).toBe(first);
      expect(Object.keys(json.items[0]).sort()).toEqual(
        [
          "valueId",
          "definitionId",
          "definitionVersionId",
          "key",
          "labelTh",
          "labelEn",
          "version",
        ].sort(),
      );
      for (const secret of [
        "PRIVATE",
        actors.admin.id,
        actors.admin.email,
        "currentValue",
        "validation",
        "createdById",
      ])
        expect(JSON.stringify(json)).not.toContain(secret);
    }
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(audits);
    const detail = await (await propertyDetail(row.id)).json();
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 1,
          snapshot: snapshot(detail, { propertyTypeId: target.id }),
        })
      ).status,
    ).toBe(409);
  });

  test("uses one full-set fingerprint across pages, including out-of-range pages and changes outside the page", async () => {
    const own = await createType(),
      target = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const fields = [];
    for (let i = 0; i < 11; i++) {
      const field = await attributeField(own.id, "TEXT", { sortOrder: i });
      fields.push(field);
      await savedAttribute(row, field, "PRIVATE-PAGED-VALUE");
    }
    const read = async (query = "", version = 1) => {
      const response = await typeChangePreview(row.id, target.id, version, "admin", query);
      expect(response.status).toBe(200);
      return response.json();
    };
    const a = await read("?pageSize=10"),
      b = await read("?pageSize=10&page=2"),
      empty = await read("?pageSize=10&page=3");
    expect(a.items).toHaveLength(10);
    expect(b.items).toHaveLength(1);
    expect(empty.items).toEqual([]);
    expect(a.totalItems).toBe(11);
    expect(a.totalPages).toBe(2);
    expect(b.confirmationKey).toBe(a.confirmationKey);
    expect(empty.confirmationKey).toBe(a.confirmationKey);
    expect(new Set([...a.items, ...b.items].map((item) => item.valueId)).size).toBe(11);
    expect((await read("?pageSize=25")).confirmationKey).toBe(a.confirmationKey);
    const targetBefore = await db.propertyType.findUniqueOrThrow({ where: { id: target.id } });
    // Include labels as well as updatedAt: a same-millisecond update still invalidates the key.
    await db.propertyType.update({
      where: { id: target.id },
      data: { nameTh: "Demo เป้าหมายใหม่", updatedAt: targetBefore.updatedAt },
    });
    const renamed = await read();
    expect(renamed.confirmationKey).not.toBe(a.confirmationKey);
    expect(renamed.targetPropertyType.nameTh).toBe("Demo เป้าหมายใหม่");
    expect((await writeAttributes(row.id, 1, [clearAttribute(fields[10])])).status).toBe(200);
    expect((await typeChangePreview(row.id, target.id, 1)).status).toBe(409);
    const cleared = await read("?pageSize=10", 2);
    expect(cleared.totalItems).toBe(10);
    expect(cleared.confirmationKey).not.toBe(renamed.confirmationKey);
    expect(cleared.items.map((item) => item.definitionId)).not.toContain(fields[10].definition.id);
  });

  test("handles zero impacts, same retained archived Type and rejects stale/missing/archived resources", async () => {
    const own = await createType(),
      target = await createType(),
      row = await draft({ propertyTypeId: own.id });
    let json = await (await typeChangePreview(row.id, target.id)).json();
    expect(json).toMatchObject({
      requiresConfirmation: false,
      confirmationKey: null,
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE");
    await db.propertyType.update({ where: { id: own.id }, data: { archivedAt: new Date() } });
    json = await (await typeChangePreview(row.id, own.id)).json();
    expect(json).toMatchObject({
      requiresConfirmation: false,
      confirmationKey: null,
      totalItems: 0,
      targetPropertyType: { archived: true },
    });
    expect((await typeChangePreview(row.id, randomUUID())).status).toBe(404);
    expect((await typeChangePreview(randomUUID(), target.id)).status).toBe(404);
    expect((await typeChangePreview(row.id, target.id, 2)).status).toBe(409);
    await db.propertyType.update({ where: { id: target.id }, data: { archivedAt: new Date() } });
    expect((await typeChangePreview(row.id, target.id)).status).toBe(409);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    expect((await typeChangePreview(row.id, own.id)).status).toBe(404);
  });

  test("rejects malformed preview body/query/media and checks Catalog authorization before lookup", async () => {
    const row = await draft();
    const path = `/api/v1/admin/properties/${row.id}/type-change-preview`;
    for (const input of [
      {},
      { expectedPropertyVersion: 0, targetPropertyTypeId: type.id },
      { expectedPropertyVersion: "1", targetPropertyTypeId: type.id },
      { expectedPropertyVersion: 1, targetPropertyTypeId: "bad" },
      { expectedPropertyVersion: 1, targetPropertyTypeId: type.id, confirmationKey: "forged" },
    ])
      expect((await request("admin", input, "", path)).status).toBe(400);
    for (const query of ["?page=0", "?pageSize=11", "?page=1&page=2", "?extra=x"])
      expect((await typeChangePreview(row.id, type.id, 1, "admin", query)).status).toBe(400);
    expect((await typeChangePreview("bad", type.id)).status).toBe(400);
    expect(
      (
        await fetch(base + path, {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "text/plain" },
          body: "{}",
        })
      ).status,
    ).toBe(415);
    for (const key of [undefined, "agent", "denied", "other"]) {
      expect((await typeChangePreview(row.id, type.id, 1, key ?? "")).status).toBe(key ? 403 : 401);
      expect((await typeChangePreview(randomUUID(), randomUUID(), 1, key ?? "")).status).toBe(
        key ? 403 : 401,
      );
    }
    const actor = await actorInput("admin"),
      input = { expectedPropertyVersion: 1, targetPropertyTypeId: type.id },
      page = { page: 1, pageSize: 25 };
    for (const bad of [
      { ...input, expectedPropertyVersion: 0 },
      { ...input, extra: true },
    ])
      expect(await catalog.previewPropertyTypeChange(actor, row.id, bad, page)).toEqual({
        status: "invalid-input",
      });
    expect(
      await catalog.previewPropertyTypeChange(
        { ...actor, actorSessionId: (await actorInput("manager")).actorSessionId },
        row.id,
        input,
        page,
      ),
    ).toEqual({ status: "invalid-session" });
  });

  test("rechecks preview grants/role/session after guard before reading even an empty result", async () => {
    const row = await draft(),
      key = "preview-live";
    await account(key);
    for (const mode of ["deny", "role", "revoked", "expired", "disabled"]) {
      const session = await auth.getSession(tokens[key]),
        get = auth.getSession.bind(auth);
      const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (...args) => {
        const result = await get(...args);
        if (mode === "deny") await grant(key, "DENY");
        if (mode === "role")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { roleId: (await ensureInternalRole(db, "agent")).id },
          });
        if (mode === "revoked")
          await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        if (mode === "expired")
          await db.session.update({
            where: { id: session.id },
            data: { createdAt: new Date(0), expiresAt: new Date(1) },
          });
        if (mode === "disabled")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { status: "DISABLED" },
          });
        return result;
      });
      try {
        expect((await typeChangePreview(row.id, type.id, 1, key)).status).toBe(
          ["deny", "role"].includes(mode) ? 403 : 401,
        );
      } finally {
        spy.mockRestore();
      }
      await db.userGrant.deleteMany({ where: { userId: actors[key].id } });
      await db.internalUser.update({
        where: { id: actors[key].id },
        data: { status: "ACTIVE", roleId: (await ensureInternalRole(db, "manager")).id },
      });
      tokens[key] = (await auth.login({ email: actors[key].email, password })).token;
    }
  });

  test("keeps preview version, labels, count and fingerprint on one snapshot during concurrent changes", async () => {
    const own = await createType(),
      target = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    await savedAttribute(row, field, "PRIVATE");
    const before = await (await typeChangePreview(row.id, target.id)).json();
    const transaction = db.$transaction.bind(db),
      actor = await actorInput("admin");
    let changed = false;
    const spy = vi.spyOn(db, "$transaction").mockImplementationOnce((action, options) =>
      transaction(async (tx) => {
        const query = tx.$queryRaw.bind(tx);
        const local = vi.spyOn(tx, "$queryRaw").mockImplementation(async (...args) => {
          const result = await query(...args);
          if (!changed && args[0]?.sql?.includes('AS "confirmationKey"')) {
            await db.property.update({
              where: { id: row.id },
              data: { version: { increment: 1 } },
            });
            await db.propertyType.update({
              where: { id: target.id },
              data: { nameTh: "Demo changed during preview" },
            });
            changed = true;
          }
          return result;
        });
        try {
          return await action(tx);
        } finally {
          local.mockRestore();
        }
      }, options),
    );
    let result;
    try {
      result = await catalog.previewPropertyTypeChange(
        actor,
        row.id,
        { targetPropertyTypeId: target.id, expectedPropertyVersion: 1 },
        { page: 1, pageSize: 25 },
      );
    } finally {
      spy.mockRestore();
    }
    expect(changed).toBe(true);
    expect(result).toEqual({ status: "ok", data: before });
    const after = await (await typeChangePreview(row.id, target.id, 2)).json();
    expect(after.confirmationKey).not.toBe(before.confirmationKey);
    expect(after.targetPropertyType.nameTh).toBe("Demo changed during preview");
  });

  test("adopts atomically with set/clear operations and rejects the entire mixed batch on invalid values", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      a = await attributeField(own.id, "NUMBER"),
      b = await attributeField(own.id, "TEXT", { validation: { maxLength: 3 } }),
      c = await attributeField(own.id, "BOOLEAN");
    await writeAttributes(row.id, 1, [
      setAttribute(a, "1.00"),
      setAttribute(b, "Old"),
      setAttribute(c, false),
    ]);
    const next = await attributeVersion(a.definition.id, own.id, "NUMBER", { version: 2 });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    expect(
      (
        await writeAttributes(row.id, 2, [
          adoptAttribute(a, next.id, "1"),
          setAttribute(b, "PRIVATE-INVALID"),
          clearAttribute(c),
        ])
      ).status,
    ).toBe(400);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const response = await writeAttributes(row.id, 2, [
      adoptAttribute(a, next.id, "1"),
      setAttribute(b, "New"),
      clearAttribute(c),
    ]);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result).toMatchObject({ propertyVersion: 3, changed: true });
    const rows = await currentAttributeRows(row.id);
    expect(rows).toHaveLength(5);
    expect(rows.filter((value) => !value.retiredAt)).toHaveLength(2);
    for (const old of values)
      expect(rows.find((value) => value.id === old.id)).toEqual({
        ...old,
        retiredAt: new Date(result.updatedAt),
        updatedAt: new Date(result.updatedAt),
      });
    const events = await db.auditEvent.findMany({
      where: { targetId: row.id, action: "property.attributes.updated" },
      orderBy: { occurredAt: "desc" },
    });
    expect(events).toHaveLength(2);
    expect(events[0].safeChanges.changes.map((change) => change.operation)).toEqual([
      "adopt",
      "set",
      "clear",
    ]);
    expect(events[0].occurredAt.toISOString()).toBe(result.updatedAt);
  });

  test("applies adoption authorization, live session checks, archived targets and version exhaustion", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "NUMBER");
    await writeAttributes(row.id, 1, [setAttribute(field, "1")]);
    const latest = await attributeVersion(field.definition.id, own.id, "NUMBER", { version: 2 }),
      change = adoptAttribute(field, latest.id, "1");
    expect((await writeAttributes(row.id, 2, [change], "")).status).toBe(401);
    for (const key of ["agent", "other", "denied"])
      expect((await writeAttributes(row.id, 2, [change], key)).status).toBe(403);
    expect((await writeAttributes(row.id, 1, [change])).status).toBe(409);
    expect((await writeAttributes(randomUUID(), 2, [change])).status).toBe(404);
    const key = "adoption-live-denial";
    await account(key);
    const original = auth.getSession.bind(auth);
    const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
      const context = await original(token);
      await grant(key, "DENY");
      return context;
    });
    try {
      expect((await writeAttributes(row.id, 2, [change], key)).status).toBe(403);
    } finally {
      spy.mockRestore();
    }
    await db.property.update({ where: { id: row.id }, data: { version: 2147483647 } });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    expect((await writeAttributes(row.id, 2147483647, [change])).status).toBe(503);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    expect((await writeAttributes(row.id, 2147483647, [change])).status).toBe(409);
  });

  test("rolls adoption history/Audit back, serializes adopters and rejects metadata revised after the guard", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "NUMBER");
    await writeAttributes(row.id, 1, [setAttribute(field, "1")]);
    const second = await attributeVersion(field.definition.id, own.id, "NUMBER", { version: 2 });
    const actor = await actorInput("admin"),
      before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    await expect(
      catalog.writePropertyAttributes({
        ...actor,
        correlationId: "invalid",
        propertyId: row.id,
        expectedPropertyVersion: 2,
        changes: [adoptAttribute(field, second.id, "1")],
      }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const results = await Promise.all([
      writeAttributes(row.id, 2, [adoptAttribute(field, second.id, "1")]),
      writeAttributes(row.id, 2, [adoptAttribute(field, second.id, "2")], "manager"),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    const saved = await currentAttributeRows(row.id);
    expect(saved).toHaveLength(2);
    expect(
      await db.auditEvent.count({
        where: { targetId: row.id, action: "property.attributes.updated" },
      }),
    ).toBe(2);
    const third = await attributeVersion(field.definition.id, own.id, "NUMBER", { version: 3 });
    const original = auth.getSession.bind(auth),
      spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
        const context = await original(token);
        await attributeVersion(field.definition.id, own.id, "NUMBER", { version: 4 });
        return context;
      });
    try {
      expect(
        (await writeAttributes(row.id, 3, [adoptAttribute(field, third.id, "3")])).status,
      ).toBe(409);
    } finally {
      spy.mockRestore();
    }
    expect(await currentAttributeRows(row.id)).toEqual(saved);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({
      version: 3,
    });
  });

  test("fails adoption closed for corrupt target rules or a forbidden cross-version data-type change", async () => {
    for (const mode of ["rules", "data-type"]) {
      const own = await createType(),
        row = await draft({ propertyTypeId: own.id }),
        field = await attributeField(own.id, "NUMBER");
      await writeAttributes(row.id, 1, [setAttribute(field, "1")]);
      const target = await attributeVersion(
        field.definition.id,
        own.id,
        mode === "rules" ? "NUMBER" : "TEXT",
        {
          version: 2,
          ...(mode === "rules" ? { validation: { providerSecret: "PRIVATE-RULES" } } : {}),
        },
      );
      const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
        values = await currentAttributeRows(row.id);
      const response = await writeAttributes(row.id, 2, [
        adoptAttribute(field, target.id, "PRIVATE-VALUE"),
      ]);
      expect(response.status).toBe(503);
      expect(await response.text()).not.toContain("PRIVATE");
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
      expect(await currentAttributeRows(row.id)).toEqual(values);
    }
  });

  test("explicitly adopts latest metadata with identical value as one real history/version/Audit change", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "NUMBER");
    await writeAttributes(row.id, 1, [setAttribute(field, "1.00")]);
    const old = (await currentAttributeRows(row.id))[0];
    const next = await attributeVersion(field.definition.id, own.id, "NUMBER", {
      version: 2,
      labelTh: "Demo หน่วยใหม่",
      unitTh: "หน่วย",
      unitEn: "units",
      validation: { min: "0", max: "10" },
    });
    const response = await writeAttributes(
      row.id,
      2,
      [adoptAttribute(field, next.id, "1.00")],
      "manager",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const result = await response.json();
    expect(result).toMatchObject({ propertyId: row.id, propertyVersion: 3, changed: true });
    const values = await currentAttributeRows(row.id);
    expect(values).toHaveLength(2);
    expect(values.find((value) => value.id === old.id)).toEqual({
      ...old,
      retiredAt: new Date(result.updatedAt),
      updatedAt: new Date(result.updatedAt),
    });
    const current = values.find((value) => value.retiredAt === null);
    expect(current).toMatchObject({
      value: "1.00",
      definitionVersionId: next.id,
      createdById: actors.manager.id,
      createdAt: new Date(result.updatedAt),
      updatedAt: new Date(result.updatedAt),
    });
    const events = await db.auditEvent.findMany({
      where: { targetId: row.id, action: "property.attributes.updated" },
      orderBy: { occurredAt: "desc" },
    });
    expect(events).toHaveLength(2);
    expect(events[0].correlationId).toBe(response.headers.get("x-correlation-id"));
    expect(events[0].safeChanges).toMatchObject({
      fromVersion: 2,
      toVersion: 3,
      changes: [
        {
          operation: "adopt",
          definitionId: field.definition.id,
          fromVersionId: field.version.id,
          toVersionId: next.id,
        },
      ],
    });
    expect(JSON.stringify(events[0].safeChanges)).not.toContain("1.00");
    const read = await (await attributes(row.id)).json();
    expect(read.items[0]).toMatchObject({
      definitionVersion: { versionId: next.id, version: 2, labelTh: "Demo หน่วยใหม่" },
      newerVersion: null,
      currentValue: { value: "1.00", createdByName: actors.manager.displayName },
    });
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, next.id, "1.00")])).status,
    ).toBe(409);
    expect(
      (await writeAttributes(row.id, 3, [adoptAttribute(field, next.id, "1.00")])).status,
    ).toBe(409);
    expect(
      await (await writeAttributes(row.id, 3, [setAttribute(field, "1", next.id)])).json(),
    ).toMatchObject({ changed: false, propertyVersion: 3 });
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect(
      await db.auditEvent.count({
        where: { targetId: row.id, action: "property.attributes.updated" },
      }),
    ).toBe(2);
  });

  test("validates explicit adopted values against new options while retaining old valid option history", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "SINGLE_SELECT");
    await writeAttributes(row.id, 1, [setAttribute(field, "garden")]);
    const next = await attributeVersion(field.definition.id, own.id, "SINGLE_SELECT", {
      version: 2,
      options: { create: { key: "pool", labelTh: "Demo สระ", labelEn: "Demo pool" } },
    });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      old = await currentAttributeRows(row.id);
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, next.id, "garden")])).status,
    ).toBe(400);
    expect((await writeAttributes(row.id, 2, [setAttribute(field, "pool", next.id)])).status).toBe(
      409,
    );
    for (const change of [
      { operation: "adopt", definitionId: field.definition.id, definitionVersionId: next.id },
      adoptAttribute(field, next.id, null),
    ])
      expect((await writeAttributes(row.id, 2, [change])).status).toBe(400);
    expect(
      (
        await writeAttributes(row.id, 2, [
          adoptAttribute(field, next.id, "pool"),
          clearAttribute(field),
        ])
      ).status,
    ).toBe(400);
    expect(await currentAttributeRows(row.id)).toEqual(old);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, next.id, "pool")])).status,
    ).toBe(200);
    const rows = await currentAttributeRows(row.id);
    expect(rows.find((value) => value.id === old[0].id)).toMatchObject({
      value: "garden",
      definitionVersionId: field.version.id,
      retiredAt: expect.any(Date),
    });
    expect(rows.find((value) => value.retiredAt === null)).toMatchObject({
      value: "pool",
      definitionVersionId: next.id,
    });
  });

  test("rejects adoption without current values, non-latest/older/same/inapplicable targets and deprecated definitions", async () => {
    const own = await createType(),
      other = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id);
    const second = await attributeVersion(field.definition.id, own.id, "TEXT", { version: 2 });
    expect(
      (await writeAttributes(row.id, 1, [adoptAttribute(field, second.id, "Demo")])).status,
    ).toBe(409);
    await writeAttributes(row.id, 1, [setAttribute(field, "Demo current", second.id)]);
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, second.id, "Demo")])).status,
    ).toBe(409);
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, field.version.id, "Demo")])).status,
    ).toBe(409);
    const third = await attributeVersion(field.definition.id, own.id, "TEXT", { version: 3 });
    const fourth = await attributeVersion(field.definition.id, other.id, "TEXT", { version: 4 });
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, third.id, "Demo")])).status,
    ).toBe(409);
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, fourth.id, "Demo")])).status,
    ).toBe(409);
    const fifth = await attributeVersion(field.definition.id, own.id, "TEXT", { version: 5 });
    await db.attributeDefinition.update({
      where: { id: field.definition.id },
      data: { deprecatedAt: new Date() },
    });
    expect(
      (await writeAttributes(row.id, 2, [adoptAttribute(field, fifth.id, "Demo")])).status,
    ).toBe(409);
    await writeAttributes(row.id, 2, [clearAttribute(field)]);
    expect(
      (await writeAttributes(row.id, 3, [adoptAttribute(field, fifth.id, "Demo historical")]))
        .status,
    ).toBe(409);
    expect((await currentAttributeRows(row.id)).every((value) => value.retiredAt !== null)).toBe(
      true,
    );
    const fresh = await draft({ propertyTypeId: own.id }),
      active = await attributeField(own.id);
    await writeAttributes(fresh.id, 1, [setAttribute(active, "Demo old")]);
    const latest = await attributeVersion(active.definition.id, own.id, "TEXT", { version: 2 });
    await writeAttributes(fresh.id, 2, [clearAttribute(active)]);
    expect(
      (await writeAttributes(fresh.id, 3, [adoptAttribute(active, latest.id, "Demo old")])).status,
    ).toBe(409);
    expect(
      (
        await writeAttributes(fresh.id, 3, [
          setAttribute(active, "Demo explicit re-entry", latest.id),
        ])
      ).status,
    ).toBe(200);
  });

  test("blocks unconfirmed type changes with 409 while retaining compatible values and missing-Type behavior", async () => {
    const own = await createType(),
      other = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id);
    await writeAttributes(row.id, 1, [setAttribute(field, "Demo retained history")]);
    const current = await (await propertyDetail(row.id)).json(),
      before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 2,
          snapshot: snapshot(current, { propertyTypeId: other.id }),
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 2,
          snapshot: snapshot(current, { propertyTypeId: randomUUID() }),
        })
      ).status,
    ).toBe(404);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 2,
          snapshot: snapshot(current, { internalName: "Demo independent core edit" }),
        })
      ).status,
    ).toBe(200);
    await writeAttributes(row.id, 3, [clearAttribute(field)]);
    let detail = await (await propertyDetail(row.id)).json();
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 4,
          snapshot: snapshot(detail, { propertyTypeId: other.id }),
        })
      ).status,
    ).toBe(200);
    detail = await (await propertyDetail(row.id)).json();
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 5,
          snapshot: snapshot(detail, { propertyTypeId: own.id }),
        })
      ).status,
    ).toBe(200);
    expect((await (await attributes(row.id)).json()).items[0].currentValue).toBeNull();
    const shared = await attributeField(own.id, "TEXT", {
        propertyTypes: { create: [{ propertyTypeId: own.id }, { propertyTypeId: other.id }] },
      }),
      compatible = await draft({ propertyTypeId: own.id });
    await writeAttributes(compatible.id, 1, [setAttribute(shared, "Demo compatible")]);
    const saved = await currentAttributeRows(compatible.id),
      compatibleDetail = await (await propertyDetail(compatible.id)).json();
    expect(
      (
        await putProperty(compatible.id, {
          expectedVersion: 2,
          snapshot: snapshot(compatibleDetail, { propertyTypeId: other.id }),
        })
      ).status,
    ).toBe(200);
    expect(await currentAttributeRows(compatible.id)).toEqual(saved);
  });

  test("atomically creates all six Attribute Value types with one version/Audit and safe exact timestamps", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id, bedrooms: 0, floorLabel: "G" });
    const fields = [],
      values = [
        "PRIVATE-ATTRIBUTE-TEXT",
        "999999999999.999999",
        false,
        "garden",
        ["garden"],
        "2024-02-29",
      ];
    for (const kind of ["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"])
      fields.push(await attributeField(own.id, kind));
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const response = await writeAttributes(
      row.id,
      1,
      fields.map((field, i) => setAttribute(field, values[i])),
      "manager",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const result = await response.json();
    expect(result).toMatchObject({ propertyId: row.id, propertyVersion: 2, changed: true });
    const after = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(after).toEqual({ ...before, version: 2, updatedAt: new Date(result.updatedAt) });
    const saved = await currentAttributeRows(row.id);
    expect(saved).toHaveLength(6);
    for (const value of saved)
      expect(value).toMatchObject({
        createdById: actors.manager.id,
        createdAt: after.updatedAt,
        updatedAt: after.updatedAt,
        retiredAt: null,
      });
    const audits = await db.auditEvent.findMany({
      where: { targetId: row.id, action: "property.attributes.updated" },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0].occurredAt).toEqual(after.updatedAt);
    expect(audits[0].correlationId).toBe(response.headers.get("x-correlation-id"));
    expect(audits[0].safeChanges).toMatchObject({
      propertyCode: row.propertyCode,
      fromVersion: 1,
      toVersion: 2,
    });
    expect(audits[0].safeChanges.changes).toHaveLength(6);
    expect(JSON.stringify(audits)).not.toContain("PRIVATE-ATTRIBUTE-TEXT");
    const read = await (await attributes(row.id)).json();
    expect(read.propertyVersion).toBe(2);
    for (const [i, field] of fields.entries())
      expect(
        read.items.find((item) => item.definitionId === field.definition.id).currentValue.value,
      ).toEqual(values[i]);
  });

  test("replaces and explicitly clears values while preserving history and untouched fields", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const text = await attributeField(own.id, "TEXT", {
        isRequired: true,
        validation: { minLength: 1 },
      }),
      bool = await attributeField(own.id, "BOOLEAN"),
      keep = await attributeField(own.id, "NUMBER");
    expect(
      (
        await writeAttributes(row.id, 1, [
          setAttribute(text, "Demo old"),
          setAttribute(bool, true),
          setAttribute(keep, "2.000000"),
        ])
      ).status,
    ).toBe(200);
    const before = await currentAttributeRows(row.id),
      unchanged = before.find((value) => value.definitionId === keep.definition.id);
    const response = await writeAttributes(row.id, 2, [
      setAttribute(text, "Demo new"),
      clearAttribute(bool),
    ]);
    expect(response.status).toBe(200);
    const result = await response.json(),
      after = await currentAttributeRows(row.id);
    expect(result).toMatchObject({ propertyVersion: 3, changed: true });
    expect(after).toHaveLength(4);
    for (const old of before.filter((value) => value.id !== unchanged.id))
      expect(after.find((value) => value.id === old.id)).toEqual({
        ...old,
        retiredAt: new Date(result.updatedAt),
        updatedAt: new Date(result.updatedAt),
      });
    expect(after.find((value) => value.id === unchanged.id)).toEqual(unchanged);
    expect(
      after.find((value) => value.definitionId === text.definition.id && value.retiredAt === null)
        .value,
    ).toBe("Demo new");
    expect((await writeAttributes(row.id, 3, [clearAttribute(text)])).status).toBe(200); // Draft completeness is not publication validation.
    expect(
      (await currentAttributeRows(row.id)).filter((value) => value.retiredAt === null),
    ).toEqual([unchanged]);
  });

  test("keeps equivalent numeric/set values and empty clears as true no-ops with stale checks intact", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const number = await attributeField(own.id, "NUMBER"),
      multi = await attributeField(own.id, "MULTI_SELECT", {
        options: {
          create: [
            { key: "garden", labelTh: "Demo", labelEn: "Demo" },
            { key: "pool", labelTh: "Demo", labelEn: "Demo" },
          ],
        },
      }),
      empty = await attributeField(own.id);
    expect(
      (
        await writeAttributes(row.id, 1, [
          setAttribute(number, "1.00"),
          setAttribute(multi, ["garden", "pool"]),
        ])
      ).status,
    ).toBe(200);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id),
      count = await db.auditEvent.count({ where: { targetId: row.id } });
    const changes = [
      setAttribute(number, "1"),
      setAttribute(multi, ["pool", "garden"]),
      clearAttribute(empty),
    ];
    const response = await writeAttributes(row.id, 2, changes);
    expect(await response.json()).toEqual({
      propertyId: row.id,
      propertyVersion: 2,
      updatedAt: before.updatedAt.toISOString(),
      changed: false,
    });
    expect((await writeAttributes(row.id, 1, changes)).status).toBe(409);
    expect(
      (await writeAttributes(row.id, 2, [setAttribute(multi, ["garden", "garden"])])).status,
    ).toBe(400);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(count);
  });

  test("requires latest versions for first/re-entry but edits existing saved versions without implicit adoption", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "SINGLE_SELECT");
    const second = await attributeVersion(field.definition.id, own.id, "SINGLE_SELECT", {
      version: 2,
      options: {
        create: [
          { key: "pool", labelTh: "Demo", labelEn: "Demo" },
          { key: "gym", labelTh: "Demo", labelEn: "Demo" },
        ],
      },
    });
    expect((await writeAttributes(row.id, 1, [setAttribute(field, "garden")])).status).toBe(409);
    expect(
      (await writeAttributes(row.id, 1, [setAttribute(field, "pool", second.id)])).status,
    ).toBe(200);
    const third = await attributeVersion(field.definition.id, own.id, "SINGLE_SELECT", {
      version: 3,
    });
    expect((await writeAttributes(row.id, 2, [setAttribute(field, "gym", second.id)])).status).toBe(
      200,
    );
    expect(
      (await writeAttributes(row.id, 3, [setAttribute(field, "garden", third.id)])).status,
    ).toBe(409);
    expect((await writeAttributes(row.id, 3, [clearAttribute(field)])).status).toBe(200);
    expect(
      (await writeAttributes(row.id, 4, [setAttribute(field, "pool", second.id)])).status,
    ).toBe(409);
    expect(
      (await writeAttributes(row.id, 4, [setAttribute(field, "garden", third.id)])).status,
    ).toBe(200);
    const rows = await currentAttributeRows(row.id);
    expect(rows).toHaveLength(3);
    expect(rows.filter((value) => value.retiredAt === null)[0]).toMatchObject({
      value: "garden",
      definitionVersionId: third.id,
    });
  });

  test("allows only clearing deprecated definitions and preserves archived type references", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "NUMBER");
    await db.propertyType.update({ where: { id: own.id }, data: { archivedAt: new Date() } });
    expect((await writeAttributes(row.id, 1, [setAttribute(field, "1")])).status).toBe(200);
    await db.attributeDefinition.update({
      where: { id: field.definition.id },
      data: { deprecatedAt: new Date() },
    });
    expect((await writeAttributes(row.id, 2, [setAttribute(field, "1.00")])).status).toBe(409);
    expect((await writeAttributes(row.id, 2, [clearAttribute(field)])).status).toBe(200);
    expect((await writeAttributes(row.id, 3, [setAttribute(field, "2")])).status).toBe(409);
    expect(await (await writeAttributes(row.id, 3, [clearAttribute(field)])).json()).toMatchObject({
      changed: false,
      propertyVersion: 3,
    });
    expect((await currentAttributeRows(row.id))[0].value).toBe("1");
  });

  test("rejects strict transport/identity/query/media/size violations without changing state", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id);
    const change = setAttribute(field, "Demo"),
      before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    for (const body of [
      { expectedPropertyVersion: 1, changes: [] },
      { expectedPropertyVersion: 0, changes: [change] },
      { expectedPropertyVersion: 1, changes: [change], createdById: actors.admin.id },
      { expectedPropertyVersion: 1, changes: [{ ...change, value: null }] },
      { expectedPropertyVersion: 1, changes: [{ ...change, retiredAt: new Date().toISOString() }] },
      {
        expectedPropertyVersion: 1,
        changes: [change, { ...change, definitionId: change.definitionId.toUpperCase() }],
      },
      { expectedPropertyVersion: 1, changes: [{ ...clearAttribute(field), value: "forged" }] },
      {
        expectedPropertyVersion: 1,
        changes: Array.from({ length: 101 }, () => ({
          operation: "clear",
          definitionId: randomUUID(),
        })),
      },
    ])
      expect((await writeAttributes(row.id, 1, [change], "admin", { body })).status).toBe(400);
    expect((await writeAttributes(row.id, 1, [change], "admin", { query: "?page=1" })).status).toBe(
      400,
    );
    expect((await writeAttributes("bad", 1, [change])).status).toBe(400);
    expect(
      (
        await writeAttributes(row.id, 1, [change], "admin", {
          headers: { "content-type": "text/plain" },
        })
      ).status,
    ).toBe(415);
    expect(
      (await writeAttributes(row.id, 1, [setAttribute(field, "x".repeat(120000))])).status,
    ).toBe(413);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual([]);
  });

  test("rejects an entire batch when any member is invalid, missing, stale or inapplicable", async () => {
    const own = await createType(),
      other = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      good = await attributeField(own.id),
      number = await attributeField(own.id, "NUMBER"),
      foreign = await attributeField(other.id);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    for (const [bad, status] of [
      [setAttribute(number, "bad"), 400],
      [setAttribute(foreign, "Demo"), 409],
      [{ ...setAttribute(number, "1"), definitionVersionId: randomUUID() }, 409],
      [{ operation: "clear", definitionId: randomUUID() }, 404],
    ]) {
      expect(
        (await writeAttributes(row.id, 1, [setAttribute(good, "PRIVATE-ATOMIC-VALUE"), bad]))
          .status,
      ).toBe(status);
      expect(await currentAttributeRows(row.id)).toEqual([]);
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    }
    expect(
      await db.auditEvent.count({
        where: { targetId: row.id, action: "property.attributes.updated" },
      }),
    ).toBe(0);
    for (const [kind, value] of [
      ["TEXT", 123],
      ["NUMBER", 0],
      ["BOOLEAN", "false"],
      ["SINGLE_SELECT", "unknown"],
      ["MULTI_SELECT", ["garden", "garden"]],
      ["DATE", "2023-02-29"],
    ]) {
      const field = await attributeField(own.id, kind);
      expect((await writeAttributes(row.id, 1, [setAttribute(field, value)])).status).toBe(400);
    }
  });

  test("enforces Catalog authorization before writes, no-ops and missing-resource lookup", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id);
    expect((await writeAttributes(row.id, 1, [setAttribute(field, "Demo")], "")).status).toBe(401);
    for (const key of ["agent", "other", "denied"]) {
      expect((await writeAttributes(row.id, 1, [clearAttribute(field)], key)).status).toBe(403);
      expect(
        (await writeAttributes(randomUUID(), 1, [setAttribute(field, "Demo")], key)).status,
      ).toBe(403);
    }
    expect((await writeAttributes(randomUUID(), 1, [clearAttribute(field)])).status).toBe(404);
    const actor = await actorInput("admin"),
      another = await actorInput("manager");
    expect(
      await catalog.writePropertyAttributes({
        ...actor,
        actorSessionId: another.actorSessionId,
        propertyId: row.id,
        expectedPropertyVersion: 1,
        changes: [clearAttribute(field)],
      }),
    ).toMatchObject({ status: "invalid-session" });
    expect(
      (await writeAttributes(row.id, 1, [setAttribute(field, "Demo")], "manager")).status,
    ).toBe(200);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    expect((await writeAttributes(row.id, 2, [clearAttribute(field)])).status).toBe(409);
  });

  test("rechecks live grants, role and session after the write guard before a would-be no-op", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id),
      original = auth.getSession.bind(auth);
    for (const change of ["grant", "role", "revocation", "expiry", "disabled"]) {
      const key = "attribute-write-live-" + change;
      await account(key);
      const session = await original(tokens[key]);
      const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
        const result = await original(token);
        if (change === "grant") await grant(key, "DENY");
        if (change === "role")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { roleId: actors.agent.roleId },
          });
        if (change === "revocation")
          await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        if (change === "expiry")
          await db.session.update({
            where: { id: session.id },
            data: {
              createdAt: new Date(Date.now() - 10000),
              expiresAt: new Date(Date.now() - 1000),
            },
          });
        if (change === "disabled")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { status: "DISABLED" },
          });
        return result;
      });
      try {
        expect((await writeAttributes(row.id, 1, [clearAttribute(field)], key)).status).toBe(
          ["grant", "role"].includes(change) ? 403 : 401,
        );
      } finally {
        spy.mockRestore();
      }
    }
    expect(await currentAttributeRows(row.id)).toEqual([]);
  });

  test("serializes competing attribute writers and competes with core edits on one Property version", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id);
    const responses = await Promise.all([
      writeAttributes(row.id, 1, [setAttribute(field, "Demo A")]),
      writeAttributes(row.id, 1, [setAttribute(field, "Demo B")], "manager"),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await currentAttributeRows(row.id)).toHaveLength(1);
    expect(
      await db.auditEvent.count({
        where: { targetId: row.id, action: "property.attributes.updated" },
      }),
    ).toBe(1);
    const current = await (await propertyDetail(row.id)).json();
    const raced = await Promise.all([
      writeAttributes(row.id, 2, [setAttribute(field, "Demo C")]),
      putProperty(
        row.id,
        { expectedVersion: 2, snapshot: snapshot(current, { internalName: "Demo changed core" }) },
        "manager",
      ),
    ]);
    expect(raced.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({
      version: 3,
    });
  });

  test("holds Definition root locks against concurrent revision and deprecation", async () => {
    for (const change of ["revision", "deprecation"]) {
      const own = await createType(),
        row = await draft({ propertyTypeId: own.id }),
        field = await attributeField(own.id);
      let ready, release;
      const started = new Promise((resolve) => {
          ready = resolve;
        }),
        gate = new Promise((resolve) => {
          release = resolve;
        });
      const mutation = db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM attribute_definitions WHERE id=${field.definition.id}::uuid FOR UPDATE`;
        if (change === "revision")
          await tx.attributeDefinitionVersion.create({
            data: {
              definitionId: field.definition.id,
              version: 2,
              dataType: "TEXT",
              labelTh: "Demo",
              labelEn: "Demo",
              createdById: actors.superadmin.id,
              propertyTypes: { create: { propertyTypeId: own.id } },
            },
          });
        else
          await tx.attributeDefinition.update({
            where: { id: field.definition.id },
            data: { deprecatedAt: new Date() },
          });
        ready();
        await gate;
      });
      await started;
      const pending = writeAttributes(row.id, 1, [setAttribute(field, "Demo locked")]);
      let waiting = false;
      try {
        for (let attempt = 0; attempt < 40 && !waiting; attempt++) {
          const [state] =
            await db.$queryRaw`SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE '%attribute_definitions%FOR SHARE%') AS waiting`;
          waiting = state.waiting;
          if (!waiting) await setTimeout(20);
        }
        expect(waiting).toBe(true);
      } finally {
        release();
        await mutation;
      }
      expect((await pending).status).toBe(409);
      expect(await currentAttributeRows(row.id)).toEqual([]);
    }
  });

  test("rolls back Property version, replacement/retirement and Audit after downstream failures", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id),
      second = await attributeField(own.id);
    await writeAttributes(row.id, 1, [
      setAttribute(field, "Demo old"),
      setAttribute(second, "Demo keep"),
    ]);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id),
      actor = await actorInput("admin");
    const input = {
      ...actor,
      propertyId: row.id,
      expectedPropertyVersion: 2,
      changes: [setAttribute(field, "PRIVATE-ROLLBACK-VALUE"), clearAttribute(second)],
    };
    await expect(
      catalog.writePropertyAttributes({ ...input, correlationId: "invalid" }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const transaction = db.$transaction.bind(db);
    const spy = vi.spyOn(db, "$transaction").mockImplementationOnce((action, options) =>
      transaction(async (tx) => {
        const local = vi
          .spyOn(tx.propertyAttributeValue, "updateMany")
          .mockResolvedValueOnce({ count: 0 });
        try {
          return await action(tx);
        } finally {
          local.mockRestore();
        }
      }, options),
    );
    try {
      await expect(catalog.writePropertyAttributes(input)).rejects.toThrow(
        /Locked attribute retirement/,
      );
    } finally {
      spy.mockRestore();
    }
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    expect(
      await db.auditEvent.count({
        where: { targetId: row.id, action: "property.attributes.updated" },
      }),
    ).toBe(1);
  });

  test("permits no-ops at counter exhaustion but rejects real writes and corrupt metadata", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id }),
      field = await attributeField(own.id, "NUMBER");
    await writeAttributes(row.id, 1, [setAttribute(field, "1.00")]);
    await db.property.update({ where: { id: row.id }, data: { version: 2147483647 } });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      values = await currentAttributeRows(row.id);
    expect(
      await (await writeAttributes(row.id, 2147483647, [setAttribute(field, "1")])).json(),
    ).toMatchObject({ changed: false, propertyVersion: 2147483647 });
    expect((await writeAttributes(row.id, 2147483647, [setAttribute(field, "2")])).status).toBe(
      503,
    );
    expect((await writeAttributes(row.id, 2147483647, [clearAttribute(field)])).status).toBe(503);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await currentAttributeRows(row.id)).toEqual(values);
    const broken = await attributeField(own.id, "TEXT", {
        validation: { providerSecret: "PRIVATE-METADATA" },
      }),
      fresh = await draft({ propertyTypeId: own.id });
    const response = await writeAttributes(fresh.id, 1, [setAttribute(broken, "PRIVATE-VALUE")]);
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("PRIVATE");
    expect(await currentAttributeRows(fresh.id)).toEqual([]);
  });
  async function attributeVersion(definitionId, typeId, dataType = "TEXT", extra = {}) {
    return db.attributeDefinitionVersion.create({
      data: {
        definitionId,
        version: 1,
        dataType,
        labelTh: "Demo หัวข้อเดิม",
        labelEn: "Demo original label",
        createdById: actors.admin.id,
        propertyTypes: { create: { propertyTypeId: typeId } },
        ...(dataType.includes("SELECT")
          ? { options: { create: { key: "garden", labelTh: "Demo สวน", labelEn: "Demo garden" } } }
          : {}),
        ...extra,
      },
    });
  }
  async function attributeField(
    typeId,
    dataType = "TEXT",
    extra = {},
    key = "fixture-" + randomUUID(),
  ) {
    const definition = await db.attributeDefinition.create({
      data: { key, createdById: actors.admin.id },
    });
    return { definition, version: await attributeVersion(definition.id, typeId, dataType, extra) };
  }
  const savedAttribute = (row, field, value) =>
    db.propertyAttributeValue.create({
      data: {
        propertyId: row.id,
        definitionId: field.definition.id,
        definitionVersionId: field.version.id,
        value,
        createdById: actors.admin.id,
      },
    });

  test("reads empty applicable fields with Catalog rights without granting Schema editing or exposing private metadata", async () => {
    const own = await createType(),
      row = await draft({
        propertyTypeId: own.id,
        internalName: "PRIVATE-ATTRIBUTE-SUBJECT",
        legacyReference: "PRIVATE-LEGACY",
      });
    const field = await attributeField(own.id);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const audits = await db.auditEvent.count({ where: { targetId: row.id } });
    for (const key of ["superadmin", "admin", "manager"]) {
      const response = await attributes(row.id.toUpperCase(), key);
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toContain("no-store");
      const json = await response.json();
      expect(json).toMatchObject({
        propertyId: row.id,
        propertyCode: row.propertyCode,
        propertyVersion: 1,
        totalItems: 1,
        totalPages: 1,
        page: 1,
        pageSize: 25,
        items: [
          {
            definitionId: field.definition.id,
            deprecated: false,
            currentValue: null,
            newerVersion: null,
            definitionVersion: { versionId: field.version.id, version: 1, labelTh: "Demo หัวข้อเดิม" },
          },
        ],
      });
      const text = JSON.stringify(json);
      for (const secret of [
        "PRIVATE-ATTRIBUTE-SUBJECT",
        "PRIVATE-LEGACY",
        actors.admin.email,
        actors.admin.id,
        "createdById",
        "propertyTypeIds",
        "provider",
        "tokenDigest",
      ])
        expect(text).not.toContain(secret);
    }
    expect(
      (await request("manager", undefined, "", "/api/v1/admin/attribute-definitions")).status,
    ).toBe(403);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(audits);
    expect(await db.propertyAttributeValue.count({ where: { propertyId: row.id } })).toBe(0);
  });

  test("retains saved-version options/validation and nullable timestamps for exact values without implicit adoption", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id, "SINGLE_SELECT");
    const saved = await savedAttribute(row, field, "garden");
    const latest = await attributeVersion(field.definition.id, own.id, "SINGLE_SELECT", {
      version: 2,
      labelTh: "Demo หัวข้อใหม่",
      options: { create: { key: "pool", labelTh: "Demo สระ", labelEn: "Demo pool" } },
    });
    const before = await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: saved.id } });
    const json = await (await attributes(row.id)).json();
    expect(json.items[0]).toMatchObject({
      definitionVersion: { versionId: field.version.id, version: 1, options: [{ key: "garden" }] },
      newerVersion: { versionId: latest.id, version: 2, options: [{ key: "pool" }] },
      currentValue: {
        id: saved.id,
        value: "garden",
        createdAt: saved.createdAt.toISOString(),
        updatedAt: saved.updatedAt.toISOString(),
        createdByName: actors.admin.displayName,
      },
    });
    const other = await createType();
    await attributeVersion(field.definition.id, other.id, "SINGLE_SELECT", { version: 3 });
    expect((await (await attributes(row.id)).json()).items[0].newerVersion).toBeNull();
    await db.attributeDefinition.update({
      where: { id: field.definition.id },
      data: { deprecatedAt: new Date() },
    });
    expect((await (await attributes(row.id)).json()).items[0]).toMatchObject({
      deprecated: true,
      newerVersion: null,
      currentValue: { value: "garden" },
    });
    expect(await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: saved.id } })).toEqual(
      before,
    );
    const boolean = await attributeField(own.id, "BOOLEAN");
    await savedAttribute(row, boolean, false);
    const number = await attributeField(own.id, "NUMBER");
    await savedAttribute(row, number, "999999999999.999999");
    const date = await attributeField(own.id, "DATE");
    await savedAttribute(row, date, "2024-02-29");
    const values = (await (await attributes(row.id)).json()).items.map(
      (item) => item.currentValue?.value,
    );
    expect(values).toEqual(expect.arrayContaining([false, "999999999999.999999", "2024-02-29"]));
  });

  test("excludes retired/deprecated empty and non-applicable latest fields, including a type change back", async () => {
    const own = await createType(),
      other = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const retained = await attributeField(own.id);
    const retired = await savedAttribute(row, retained, "PRIVATE-RETIRED-VALUE");
    const retiredAt = new Date(Date.now() + 1000);
    await db.propertyAttributeValue.update({
      where: { id: retired.id },
      data: { retiredAt, updatedAt: retiredAt },
    });
    await db.property.update({ where: { id: row.id }, data: { propertyTypeId: other.id } });
    await db.property.update({ where: { id: row.id }, data: { propertyTypeId: own.id } });
    const deprecated = await attributeField(own.id);
    await db.attributeDefinition.update({
      where: { id: deprecated.definition.id },
      data: { deprecatedAt: new Date() },
    });
    const moved = await attributeField(own.id);
    await attributeVersion(moved.definition.id, other.id, "TEXT", { version: 2 });
    await attributeField(other.id);
    const json = await (await attributes(row.id)).json();
    expect(json.totalItems).toBe(1);
    expect(json.items[0]).toMatchObject({
      definitionId: retained.definition.id,
      currentValue: null,
    });
    expect(JSON.stringify(json)).not.toContain(retired.id);
    expect(JSON.stringify(json)).not.toContain("PRIVATE-RETIRED-VALUE");
    expect(
      await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: retired.id } }),
    ).toMatchObject({ retiredAt, value: "PRIVATE-RETIRED-VALUE" });
    await db.propertyType.update({ where: { id: own.id }, data: { archivedAt: new Date() } });
    expect((await attributes(row.id)).status).toBe(200);
  });

  test("bounds/stably paginates attribute definitions and handles empty/past-end pages", async () => {
    const own = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const empty = await (await attributes(row.id)).json();
    expect(empty).toMatchObject({ totalItems: 0, totalPages: 0, items: [] });
    const prefix = "fixture-order-" + randomUUID().slice(0, 8);
    const fields = [];
    for (let index = 0; index < 13; index++)
      fields.push(
        await attributeField(
          own.id,
          "TEXT",
          { sortOrder: 7 },
          prefix + "-" + String(index).padStart(2, "0"),
        ),
      );
    const first = await (await attributes(row.id, "admin", "?pageSize=10")).json();
    const second = await (await attributes(row.id, "admin", "?page=2&pageSize=10")).json();
    expect(first).toMatchObject({ page: 1, pageSize: 10, totalItems: 13, totalPages: 2 });
    expect([...first.items, ...second.items].map((item) => item.definitionId)).toEqual(
      fields.map((field) => field.definition.id),
    );
    expect((await (await attributes(row.id, "admin", "?page=3&pageSize=10")).json()).items).toEqual(
      [],
    );
    for (const query of [
      "?page=0",
      "?page=1&page=2",
      "?pageSize=11",
      "?pageSize=101",
      "?page=1000001",
      "?anything=1",
      "?page=1%27--",
    ])
      expect((await attributes(row.id, "admin", query)).status).toBe(400);
  });

  test("checks read authorization before Property lookup and rejects missing/archived/invalid targets", async () => {
    const row = await draft();
    expect((await attributes(row.id, "")).status).toBe(401);
    for (const key of ["agent", "other", "denied"]) {
      expect((await attributes(row.id, key)).status).toBe(403);
      expect((await attributes(randomUUID(), key)).status).toBe(403);
    }
    expect((await attributes("bad")).status).toBe(400);
    expect((await attributes(randomUUID())).status).toBe(404);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    expect((await attributes(row.id)).status).toBe(404);
    const actor = await actorInput("admin"),
      otherActor = await actorInput("manager");
    expect(
      await catalog.readPropertyAttributes(
        { ...actor, actorSessionId: otherActor.actorSessionId },
        row.id,
        { page: 1, pageSize: 25 },
      ),
    ).toMatchObject({ status: "invalid-session" });
  });

  test("rechecks grant, role and session state after the attribute read guard", async () => {
    const original = auth.getSession.bind(auth),
      row = await draft();
    for (const change of ["grant", "role", "revocation", "expiry", "disabled"]) {
      const key = "attribute-read-live-" + change;
      await account(key);
      const session = await original(tokens[key]);
      const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
        const context = await original(token);
        if (change === "grant") await grant(key, "DENY");
        if (change === "role")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { roleId: actors.agent.roleId },
          });
        if (change === "revocation")
          await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        if (change === "expiry")
          await db.session.update({
            where: { id: session.id },
            data: {
              createdAt: new Date(Date.now() - 10000),
              expiresAt: new Date(Date.now() - 1000),
            },
          });
        if (change === "disabled")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { status: "DISABLED" },
          });
        return context;
      });
      try {
        expect((await attributes(row.id, key)).status).toBe(
          ["grant", "role"].includes(change) ? 403 : 401,
        );
      } finally {
        spy.mockRestore();
      }
    }
  });

  test("keeps attribute count/page/version on the same snapshot across concurrent definition revision", async () => {
    const own = await createType(),
      other = await createType(),
      row = await draft({ propertyTypeId: own.id });
    const field = await attributeField(own.id);
    const actor = await actorInput("admin"),
      transaction = db.$transaction.bind(db);
    let revisedDuringRead = false;
    const spy = vi.spyOn(db, "$transaction").mockImplementationOnce((action, options) =>
      transaction(async (tx) => {
        const find = tx.attributeDefinition.findMany.bind(tx.attributeDefinition);
        const local = vi
          .spyOn(tx.attributeDefinition, "findMany")
          .mockImplementationOnce(async (args) => {
            await attributeVersion(field.definition.id, other.id, "TEXT", {
              version: 2,
              createdById: actors.superadmin.id,
            });
            await db.property.update({
              where: { id: row.id },
              data: { version: { increment: 1 } },
            });
            revisedDuringRead = true;
            return find(args);
          });
        try {
          return await action(tx);
        } finally {
          local.mockRestore();
        }
      }, options),
    );
    let result;
    try {
      result = await catalog.readPropertyAttributes(actor, row.id, { page: 1, pageSize: 25 });
    } finally {
      spy.mockRestore();
    }
    expect(revisedDuringRead).toBe(true);
    expect(result).toMatchObject({
      status: "ok",
      data: { totalItems: 1, propertyVersion: 1, items: [{ definitionVersion: { version: 1 } }] },
    });
    expect(await (await attributes(row.id)).json()).toMatchObject({
      totalItems: 0,
      propertyVersion: 2,
    });
  });

  test("fails closed for invalid stored rule metadata or values without echoing payloads or writing", async () => {
    for (const mode of ["rules", "value"]) {
      const own = await createType(),
        row = await draft({ propertyTypeId: own.id });
      const field = await attributeField(
        own.id,
        "NUMBER",
        mode === "rules" ? { validation: { providerSecret: "PRIVATE-ATTRIBUTE-SECRET" } } : {},
      );
      if (mode === "value") await savedAttribute(row, field, "PRIVATE-ATTRIBUTE-SECRET");
      const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
      const response = await attributes(row.id);
      expect(response.status).toBe(503);
      expect(await response.text()).not.toContain("PRIVATE-ATTRIBUTE-SECRET");
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
      expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(1);
    }
  });

  test("provisions only approved role bundles idempotently while preserving schema and per-user denials", async () => {
    await provision();
    await provision();
    const bundles = await db.roleCapability.findMany({
      where: { capabilityKey: capability },
      select: { role: { select: { key: true } } },
    });
    expect(bundles.map((r) => r.role.key).sort()).toEqual(["admin", "manager", "superadmin"]);
    expect(
      await db.userGrant.findUnique({
        where: { userId_capabilityKey: { userId: actors.denied.id, capabilityKey: capability } },
      }),
    ).toMatchObject({ effect: "DENY" });
    expect((await request("manager", undefined, "", "/api/v1/admin/property-types")).status).toBe(
      403,
    );
    expect((await choices("manager")).status).toBe(200);
    expect((await request("manager", body())).status).toBe(201);
  });

  test("creates minimal standalone drafts for all eligible roles with server codes, timestamps and atomic audit", async () => {
    for (const key of ["superadmin", "admin", "manager"]) {
      const response = await request(key, body());
      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const record = await response.json();
      expect(record).toMatchObject({
        internalName: "Demo ทรัพย์รับฝากเดี่ยว",
        areaSqm: null,
        legacyReference: null,
        createdById: actors[key].id,
        createdByName: actors[key].displayName,
        propertyType: { id: type.id, nameTh: type.nameTh, nameEn: type.nameEn, archived: false },
      });
      expect(record.propertyCode).toMatch(/^PR-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
      expect(Object.keys(record).sort()).toEqual(
        [
          "id",
          "propertyCode",
          "internalName",
          "propertyType",
          "legacyReference",
          "areaSqm",
          "bedrooms",
          "bathrooms",
          "floorLabel",
          "project",
          "building",
          "createdById",
          "createdByName",
          "createdAt",
          "updatedAt",
        ].sort(),
      );
      const stored = await db.property.findUnique({ where: { id: record.id } });
      expect(record.createdAt).toBe(stored.createdAt.toISOString());
      expect(record.updatedAt).toBe(stored.updatedAt.toISOString());
      expect(stored.archivedAt).toBeNull();
      const events = await db.auditEvent.findMany({
        where: { targetId: record.id, action: "property.created" },
      });
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        actorId: actors[key].id,
        actorRoleKey: key,
        capabilityKey: capability,
        result: "SUCCEEDED",
        correlationId: response.headers.get("x-correlation-id"),
        safeChanges: { propertyCode: record.propertyCode, propertyTypeId: type.id },
      });
      expect(JSON.stringify(events[0].safeChanges)).not.toContain(record.internalName);
    }
  });

  test("stores exact optional values and rejects forged identity, workflow and malformed payloads", async () => {
    const response = await request(
      "admin",
      body({ areaSqm: "123456789012.123456", legacyReference: " OLD-1 " }),
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      areaSqm: "123456789012.123456",
      legacyReference: "OLD-1",
    });
    for (const changes of [
      { propertyCode: "PR-AAAAAAA2" },
      { createdById: actors.agent.id },
      { status: "PUBLISHED" },
      { publishedAt: new Date().toISOString() },
      { internalName: " " },
      { internalName: "x".repeat(161) },
      { propertyTypeId: "bad" },
      { legacyReference: " " },
      ...[0, 1, "0", "-1", "NaN", "Infinity", "1e2", "0.0000001", "1000000000000"].map(
        (areaSqm) => ({ areaSqm }),
      ),
    ]) {
      expect((await request("admin", body(changes))).status, JSON.stringify(changes)).toBe(400);
    }
    expect(
      (
        await fetch(base + "/api/v1/admin/properties", {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "text/plain" },
          body: "{}",
        })
      ).status,
    ).toBe(415);
    expect(
      (
        await fetch(base + "/api/v1/admin/properties", {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "application/json" },
          body: "{",
        })
      ).status,
    ).toBe(400);
  });

  test("denies unauthenticated, Agent/custom-role ALLOW and Catalog DENY without disclosing records", async () => {
    for (const [key, status] of [
      [undefined, 401],
      ["agent", 403],
      ["other", 403],
      ["denied", 403],
    ]) {
      for (const response of [
        await request(key, body({ propertyTypeId: randomUUID() })),
        await request(key),
        await choices(key),
      ]) {
        expect(response.status).toBe(status);
        const denied = await response.text();
        expect(denied).not.toContain(type.nameTh);
        expect(denied).not.toContain('"items"');
      }
    }
    expect(
      await db.property.count({
        where: { createdById: { in: [actors.agent.id, actors.other.id, actors.denied.id] } },
      }),
    ).toBe(0);
    const context = await actorInput("admin");
    await expect(
      catalog.createProperty({ ...body(), ...context, propertyCode: "PR-FORGED23" }),
    ).resolves.toMatchObject({ status: "invalid-input" });
    await expect(catalog.listProperties(context, { page: 0, pageSize: 25 })).resolves.toMatchObject(
      { status: "invalid-input" },
    );
  });

  test("validates missing/archived types and keeps historical type names without granting schema access", async () => {
    expect((await request("admin", body({ propertyTypeId: randomUUID() }))).status).toBe(404);
    const ownType = await createType();
    const created = await (
      await request("manager", body({ propertyTypeId: ownType.id.toUpperCase() }))
    ).json();
    expect(created.id).toBeTruthy();
    const result = await schema.archiveType({
      typeId: ownType.id,
      ...(await actorInput("superadmin")),
    });
    expect(result.status).toBe("archived");
    expect((await request("admin", body({ propertyTypeId: ownType.id }))).status).toBe(409);
    const list = await (await request("manager", undefined, "?pageSize=100")).json();
    expect(list.items.find((r) => r.id === created.id).propertyType).toEqual({
      id: ownType.id,
      nameTh: ownType.nameTh,
      nameEn: ownType.nameEn,
      archived: true,
    });
    const optionList = await (
      await request(
        "manager",
        undefined,
        "?pageSize=100",
        "/api/v1/admin/properties/property-type-choices",
      )
    ).json();
    expect(optionList.items.some((t) => t.id === ownType.id)).toBe(false);
    expect(
      optionList.items.every((t) => Object.keys(t).sort().join(",") === "id,nameEn,nameTh"),
    ).toBe(true);
  });

  test("retries reserved-code collisions with a bound and does not write extra audits", async () => {
    const first = await (await request("admin", body())).json();
    await db.property.update({ where: { id: first.id }, data: { archivedAt: new Date() } });
    const original = codes.next.bind(codes);
    const generate = vi
      .spyOn(codes, "next")
      .mockReturnValueOnce(first.propertyCode)
      .mockImplementation(original);
    try {
      const retry = await request("admin", body());
      expect(retry.status).toBe(201);
      const created = await retry.json();
      expect(created.propertyCode).not.toBe(first.propertyCode);
      expect(generate).toHaveBeenCalledTimes(2);
      expect(
        await db.auditEvent.count({ where: { action: "property.created", targetId: created.id } }),
      ).toBe(1);
      const marker = "Demo collision exhaustion " + randomUUID();
      generate.mockReset().mockReturnValue(first.propertyCode);
      expect((await request("admin", body({ internalName: marker }))).status).toBe(503);
      expect(generate).toHaveBeenCalledTimes(CATALOG_CODE_ATTEMPTS);
      expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
      expect(
        await db.auditEvent.count({ where: { action: "property.created", targetId: first.id } }),
      ).toBe(1);
    } finally {
      generate.mockRestore();
    }
  });

  test("rolls back a created Property when Audit persistence fails", async () => {
    const marker = "Demo rollback " + randomUUID();
    const actor = await actorInput("admin");
    await expect(
      catalog.createProperty({
        ...body({ internalName: marker }),
        ...actor,
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
    expect((await request("admin", body({ internalName: marker }))).status).toBe(201);
  });

  test("paginates active roots consistently, keeps legacy codes and excludes archived rows", async () => {
    const rows = await db.property.createManyAndReturn({
      data: Array.from({ length: 12 }, (_, i) => ({
        internalName: "Demo legacy Catalog " + i,
        propertyCode: "TEST-" + randomUUID(),
        createdById: actors.admin.id,
        propertyTypeId: type.id,
        createdAt: new Date("2100-01-01"),
        updatedAt: new Date("2100-01-01"),
      })),
      select: { id: true },
    });
    const hidden = rows[0];
    await db.property.update({ where: { id: hidden.id }, data: { archivedAt: new Date() } });
    const expected = await db.property.findMany({
      where: { archivedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 10,
      skip: 10,
    });
    const response = await request("admin", undefined, "?page=2&pageSize=10");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const page = await response.json();
    expect(page.items.map((r) => r.id)).toEqual(expected.map((r) => r.id));
    expect(page.totalItems).toBe(await db.property.count({ where: { archivedAt: null } }));
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / 10));
    const updatedName = "Demo Catalog current creator name";
    await db.internalUser.update({
      where: { id: actors.admin.id },
      data: { displayName: updatedName },
    });
    const currentNames = await (await request("admin", undefined, "?pageSize=100")).json();
    const attributed = currentNames.items.filter((item) => item.createdById === actors.admin.id);
    expect(attributed.length).toBeGreaterThan(0);
    expect(attributed.every((item) => item.createdByName === updatedName)).toBe(true);
    const last = await (await request("admin", undefined, "?page=1000&pageSize=10")).json();
    expect(last.items).toEqual([]);
    for (const query of [
      "?page=0",
      "?page=1001",
      "?pageSize=11",
      "?pageSize=1000",
      "?page=1&page=2",
      "?search=Demo",
      "?page=1e2",
    ])
      expect((await request("admin", undefined, query)).status).toBe(400);
    for (const path of ["/properties", "/api/properties", "/api/v1/properties"])
      expect((await fetch(base + path)).status).toBe(404);
  });

  test("rechecks role/grant/revocation/expiry after the HTTP guard and blocks wrong direct sessions", async () => {
    const original = auth.getSession.bind(auth);
    for (const change of ["role", "grant", "revocation", "expiry", "disabled"]) {
      const key = "live-" + change;
      await account(key);
      const session = await original(tokens[key]);
      const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
        const context = await original(token);
        if (change === "role")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { roleId: actors.agent.roleId },
          });
        if (change === "grant") await grant(key, "DENY");
        if (change === "revocation")
          await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        if (change === "expiry")
          await db.session.update({
            where: { id: session.id },
            data: {
              createdAt: new Date(Date.now() - 10000),
              expiresAt: new Date(Date.now() - 1000),
            },
          });
        if (change === "disabled")
          await db.internalUser.update({
            where: { id: actors[key].id },
            data: { status: "DISABLED" },
          });
        return context;
      });
      try {
        expect((await request(key, body())).status).toBe(
          ["role", "grant"].includes(change) ? 403 : 401,
        );
      } finally {
        spy.mockRestore();
      }
      expect(await db.property.count({ where: { createdById: actors[key].id } })).toBe(0);
    }
    const admin = await actorInput("admin"),
      manager = await actorInput("manager");
    await expect(
      catalog.createProperty({ ...body(), ...admin, actorSessionId: manager.actorSessionId }),
    ).resolves.toMatchObject({ status: "invalid-session" });
    await expect(
      catalog.listProperties(
        { ...admin, actorSessionId: manager.actorSessionId },
        { page: 1, pageSize: 25 },
      ),
    ).resolves.toMatchObject({ status: "invalid-session" });
  });

  test("serializes creation with a concurrent Property Type archive and preserves the active-type invariant", async () => {
    const ownType = await createType();
    let release, locked;
    const ready = new Promise((resolve) => (locked = resolve)),
      hold = new Promise((resolve) => (release = resolve));
    const archive = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM property_types WHERE id=${ownType.id}::uuid FOR UPDATE`;
      locked();
      await hold;
      await tx.propertyType.update({ where: { id: ownType.id }, data: { archivedAt: new Date() } });
    });
    await ready;
    let completed = false;
    const marker = "Demo archive race " + randomUUID();
    const creation = request(
      "manager",
      body({ propertyTypeId: ownType.id, internalName: marker }),
    ).then((r) => {
      completed = true;
      return r;
    });
    try {
      await setTimeout(100);
      expect(completed).toBe(false);
    } finally {
      release();
    }
    await archive;
    expect((await creation).status).toBe(409);
    expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
    const responses = await Promise.all([
      request("manager", body()),
      request("superadmin", body()),
    ]);
    expect(responses.map((r) => r.status)).toEqual([201, 201]);
  });

  async function propertyDetail(id, key = "admin") {
    return fetch(base + "/api/v1/admin/properties/" + id, {
      headers: key ? { authorization: "Bearer " + tokens[key] } : {},
    });
  }
  function snapshot(row, extra = {}) {
    return {
      internalName: row.internalName,
      propertyTypeId: row.propertyType.id,
      areaSqm: row.areaSqm,
      legacyReference: row.legacyReference,
      directProjectId: row.directProjectId ?? null,
      buildingId: row.buildingId ?? null,
      ...extra,
    };
  }
  function putProperty(id, input, key = "admin", media = "application/json") {
    return fetch(base + "/api/v1/admin/properties/" + id, {
      method: "PUT",
      headers: {
        "content-type": media,
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
      },
      body: JSON.stringify(input),
    });
  }
  async function draft(extra = {}) {
    const response = await request("manager", body(extra));
    expect(response.status).toBe(201);
    return (await propertyDetail((await response.json()).id)).json();
  }

  test("reads private detail/version and keeps static choice routes separate from Property IDs", async () => {
    const row = await draft();
    expect(row).toMatchObject({
      version: 1,
      directProjectId: null,
      buildingId: null,
      createdByName: actors.manager.displayName,
    });
    const response = await propertyDetail(row.id.toUpperCase());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(Object.keys(await response.json()).sort()).toEqual(
      [
        "id",
        "propertyCode",
        "internalName",
        "propertyType",
        "legacyReference",
        "areaSqm",
        "bedrooms",
        "bathrooms",
        "floorLabel",
        "project",
        "building",
        "createdById",
        "createdByName",
        "createdAt",
        "updatedAt",
        "version",
        "directProjectId",
        "buildingId",
      ].sort(),
    );
    expect((await propertyDetail("bad")).status).toBe(400);
    expect((await propertyDetail(randomUUID())).status).toBe(404);
    expect((await contextChoices("manager", "project")).status).toBe(200);
    expect((await contextChoices("manager", "building")).status).toBe(200);
    expect((await catalog.readProperty(await actorInput("admin"), "bad")).status).toBe(
      "invalid-input",
    );
  });

  test("creates and reads optional room facts with distinct null/zero and normalized floor labels", async () => {
    for (const facts of [
      { bedrooms: null, bathrooms: null, floorLabel: null },
      { bedrooms: 0, bathrooms: 0, floorLabel: "12A" },
      { bedrooms: 2, bathrooms: 1, floorLabel: " B1 " },
      { bedrooms: 2147483647, bathrooms: 2147483647, floorLabel: "ชั้นลอย" },
    ]) {
      const row = await draft(facts);
      const expected = { ...facts, floorLabel: facts.floorLabel?.trim() ?? null };
      expect(row).toMatchObject({ ...expected, version: 1 });
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject(
        expected,
      );
      const listed = (
        await (await request("manager", undefined, "?pageSize=100")).json()
      ).items.find((item) => item.id === row.id);
      expect(listed).toMatchObject(expected);
      const events = await db.auditEvent.findMany({ where: { targetId: row.id } });
      expect(events).toHaveLength(1);
      expect(events[0].action).toBe("property.created");
      expect(events[0].safeChanges).not.toHaveProperty("floorLabel");
    }
    expect(await draft()).toMatchObject({ bedrooms: null, bathrooms: null, floorLabel: null });
  });

  test("rejects invalid room values at create and edit without coercion, row changes or audits", async () => {
    const row = await draft({ bedrooms: 0, bathrooms: 1, floorLabel: "G" });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const count = await db.property.count({ where: { createdById: actors.admin.id } });
    for (const fields of [
      ...["bedrooms", "bathrooms"].flatMap((field) =>
        [-1, 1.5, 2147483648, "0", true, [], {}].map((value) => ({ [field]: value })),
      ),
      ...["", "  ", "x".repeat(33), 12, false, {}].map((floorLabel) => ({ floorLabel })),
      { floor: "12A" },
    ]) {
      expect((await request("admin", body(fields))).status).toBe(400);
      expect(
        (await putProperty(row.id, { expectedVersion: 1, snapshot: snapshot(row, fields) })).status,
      ).toBe(400);
    }
    expect(await db.property.count({ where: { createdById: actors.admin.id } })).toBe(count);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(0);
  });

  test("edits and clears room facts through current-version snapshots with safe Audit and exact no-op", async () => {
    const row = await draft({ areaSqm: "35.123456" });
    let current = row;
    for (const facts of [
      { bedrooms: 0, bathrooms: 1, floorLabel: " 12A " },
      { bedrooms: 2, bathrooms: 0, floorLabel: "G" },
      { bedrooms: null, bathrooms: null, floorLabel: null },
    ]) {
      const response = await putProperty(row.id, {
        expectedVersion: current.version,
        snapshot: snapshot(current, facts),
      });
      expect(response.status).toBe(200);
      current = await response.json();
      expect(current).toMatchObject({
        ...facts,
        floorLabel: facts.floorLabel?.trim() ?? null,
        id: row.id,
        propertyCode: row.propertyCode,
        createdById: row.createdById,
        createdAt: row.createdAt,
        areaSqm: "35.123456",
      });
      const saved = await db.property.findUniqueOrThrow({ where: { id: row.id } });
      const repeat = await putProperty(row.id, {
        expectedVersion: current.version,
        snapshot: snapshot(current, facts),
      });
      expect(repeat.status).toBe(200);
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(saved);
    }
    expect(current.version).toBe(4);
    const events = await db.auditEvent.findMany({
      where: { targetId: row.id, action: "property.updated" },
      orderBy: { occurredAt: "asc" },
    });
    expect(events).toHaveLength(3);
    for (const event of events) {
      expect(event.safeChanges.changedFields).toEqual(
        expect.arrayContaining(["bedrooms", "bathrooms", "floorLabel"]),
      );
      expect(Object.keys(event.safeChanges.before).sort()).toEqual([
        "buildingId",
        "directProjectId",
        "propertyTypeId",
      ]);
      expect(Object.keys(event.safeChanges.after).sort()).toEqual([
        "buildingId",
        "directProjectId",
        "propertyTypeId",
      ]);
      expect(JSON.stringify(event.safeChanges)).not.toContain("12A");
    }
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: current.version,
          snapshot: snapshot(current, { bedrooms: null, bathrooms: null, floorLabel: null }),
        })
      ).status,
    ).toBe(200);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(3);
    expect(
      (await putProperty(row.id, { expectedVersion: 1, snapshot: snapshot(current) })).status,
    ).toBe(409);
  });

  test("preserves omitted room facts for existing six-field clients including undefined service inputs", async () => {
    const row = await draft({ bedrooms: 0, bathrooms: 2, floorLabel: "M" });
    const response = await putProperty(row.id, {
      expectedVersion: 1,
      snapshot: snapshot(row, { internalName: "Demo older client" }),
    });
    expect(response.status).toBe(200);
    const current = await response.json();
    expect(current).toMatchObject({ bedrooms: 0, bathrooms: 2, floorLabel: "M", version: 2 });
    const event = await db.auditEvent.findFirstOrThrow({
      where: { targetId: row.id, action: "property.updated" },
    });
    expect(event.safeChanges.changedFields).toEqual(["internalName"]);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const result = await catalog.updateProperty({
      propertyId: row.id,
      expectedVersion: 2,
      snapshot: snapshot(current, {
        bedrooms: undefined,
        bathrooms: undefined,
        floorLabel: undefined,
      }),
      ...(await actorInput("admin")),
    });
    expect(result.status).toBe("unchanged");
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    const partial = await putProperty(row.id, {
      expectedVersion: 2,
      snapshot: snapshot(current, { bathrooms: null }),
    });
    expect(partial.status).toBe(200);
    expect(await partial.json()).toMatchObject({
      bedrooms: 0,
      bathrooms: null,
      floorLabel: "M",
      version: 3,
    });
  });

  test("enforces Catalog rights for facts and allows retaining an archived Type", async () => {
    const ownType = await createType();
    const row = await draft({ propertyTypeId: ownType.id, bedrooms: 0, floorLabel: "B1" });
    const input = { expectedVersion: 1, snapshot: snapshot(row, { bathrooms: 1 }) };
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect((await putProperty(row.id, input, "")).status).toBe(401);
    for (const role of ["agent", "other", "denied"])
      expect((await putProperty(row.id, input, role)).status).toBe(403);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    await db.propertyType.update({ where: { id: ownType.id }, data: { archivedAt: new Date() } });
    expect((await putProperty(row.id, input, "manager")).status).toBe(200);
    expect(await (await propertyDetail(row.id)).json()).toMatchObject({
      bedrooms: 0,
      bathrooms: 1,
      floorLabel: "B1",
      version: 2,
    });
  });

  test("serializes competing room edits and rolls facts/version back on Audit failure", async () => {
    const row = await draft();
    const responses = await Promise.all(
      ["admin", "manager"].map((key, bedrooms) =>
        putProperty(
          row.id,
          {
            expectedVersion: 1,
            snapshot: snapshot(row, { bedrooms, bathrooms: 1, floorLabel: "12A" }),
          },
          key,
        ),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    const current = await (await propertyDetail(row.id)).json();
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    await expect(
      catalog.updateProperty({
        propertyId: row.id,
        expectedVersion: 2,
        snapshot: snapshot(current, { bedrooms: null, bathrooms: null, floorLabel: null }),
        ...(await actorInput("admin")),
        correlationId: "invalid",
      }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(1);
  });

  function archiveProperty(
    id,
    input = { expectedVersion: 1 },
    key = "admin",
    media = "application/json",
  ) {
    return fetch(base + "/api/v1/admin/properties/" + id + "/archive", {
      method: "POST",
      headers: {
        "content-type": media,
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
      },
      body: JSON.stringify(input),
    });
  }
  test("archives once with retained facts/context/identity, no parent cascade and safe atomic Audit", async () => {
    const parent = await project(),
      linked = await building(parent.id);
    const row = await draft({
      buildingId: linked.id,
      areaSqm: "123456789012.123456",
      bedrooms: 0,
      bathrooms: 1,
      floorLabel: "12A",
      legacyReference: "Private archive legacy",
    });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const parentsBefore = {
      project: await db.project.findUniqueOrThrow({ where: { id: parent.id } }),
      building: await db.building.findUniqueOrThrow({ where: { id: linked.id } }),
    };
    const response = await archiveProperty(row.id.toUpperCase(), { expectedVersion: 1 }, "manager");
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const after = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(after.archivedAt).toBeInstanceOf(Date);
    expect(after.updatedAt).toEqual(after.archivedAt);
    expect(after).toEqual({
      ...before,
      version: 2,
      archivedAt: after.archivedAt,
      updatedAt: after.updatedAt,
    });
    expect({
      project: await db.project.findUniqueOrThrow({ where: { id: parent.id } }),
      building: await db.building.findUniqueOrThrow({ where: { id: linked.id } }),
    }).toEqual(parentsBefore);
    const events = await db.auditEvent.findMany({
      where: { targetId: row.id, action: "property.archived" },
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      actorId: actors.manager.id,
      actorRoleKey: "manager",
      capabilityKey: capability,
      correlationId: response.headers.get("x-correlation-id"),
      occurredAt: after.archivedAt,
      safeChanges: {
        propertyCode: row.propertyCode,
        before: { version: 1, archivedAt: null },
        after: { version: 2, archivedAt: after.archivedAt.toISOString() },
      },
    });
    expect(JSON.stringify(events[0].safeChanges)).not.toContain("Private archive legacy");
    expect(JSON.stringify(events[0].safeChanges)).not.toContain("12A");
    expect((await propertyDetail(row.id)).status).toBe(404);
    expect(
      (await (await request("manager", undefined, "?pageSize=100")).json()).items.some(
        (p) => p.id === row.id,
      ),
    ).toBe(false);
    expect(
      (
        await fetch(base + "/api/v1/admin/properties/" + row.id, {
          method: "DELETE",
          headers: { authorization: "Bearer " + tokens.admin },
        })
      ).status,
    ).toBe(404);
  });

  test("makes concurrent and later authorized archive retries no-ops with one version/Audit", async () => {
    const row = await draft();
    const responses = await Promise.all(
      ["admin", "superadmin"].map((key) => archiveProperty(row.id, { expectedVersion: 1 }, key)),
    );
    expect(responses.map((r) => r.status)).toEqual([204, 204]);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(before.version).toBe(2);
    for (const expectedVersion of [1, 2, 3])
      expect((await archiveProperty(row.id, { expectedVersion }, "manager")).status).toBe(204);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.archived" } }),
    ).toBe(1);
  });

  test("rejects active stale versions, malformed archive payloads and media without changing data", async () => {
    const row = await draft();
    expect(
      (await putProperty(row.id, { expectedVersion: 1, snapshot: snapshot(row, { bedrooms: 0 }) }))
        .status,
    ).toBe(200);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect((await archiveProperty(row.id, { expectedVersion: 1 })).status).toBe(409);
    for (const payload of [
      {},
      { expectedVersion: 0 },
      { expectedVersion: 1.5 },
      { expectedVersion: "2" },
      { expectedVersion: 2147483648 },
      { expectedVersion: 2, archivedAt: new Date().toISOString() },
      { expectedVersion: 2, createdById: actors.agent.id },
    ])
      expect((await archiveProperty(row.id, payload)).status).toBe(400);
    expect((await archiveProperty("bad", { expectedVersion: 2 })).status).toBe(400);
    expect((await archiveProperty(randomUUID(), { expectedVersion: 2 })).status).toBe(404);
    expect(
      (await archiveProperty(row.id, { expectedVersion: 2 }, "admin", "text/plain")).status,
    ).toBe(415);
    expect(
      (
        await catalog.archiveProperty({
          propertyId: row.id,
          ...(await actorInput("admin")),
          expectedVersion: 0,
        })
      ).status,
    ).toBe("invalid-input");
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.archived" } }),
    ).toBe(0);
    expect((await archiveProperty(row.id, { expectedVersion: 2 })).status).toBe(204);
    expect((await db.property.findUniqueOrThrow({ where: { id: row.id } })).version).toBe(3);
  });

  test("authorizes active archives and already-archived retries before exposing resource state", async () => {
    const row = await draft();
    for (const archived of [false, true]) {
      if (archived) expect((await archiveProperty(row.id)).status).toBe(204);
      const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
      expect((await archiveProperty(row.id, { expectedVersion: 1 }, "")).status).toBe(401);
      for (const key of ["agent", "other", "denied"]) {
        expect((await archiveProperty(row.id, { expectedVersion: 1 }, key)).status).toBe(403);
        expect((await archiveProperty(randomUUID(), { expectedVersion: 1 }, key)).status).toBe(403);
      }
      const admin = await actorInput("admin"),
        manager = await actorInput("manager");
      expect(
        (
          await catalog.archiveProperty({
            ...admin,
            actorSessionId: manager.actorSessionId,
            propertyId: row.id,
            expectedVersion: 1,
          })
        ).status,
      ).toBe("invalid-session");
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    }
  });

  test("rechecks live scope/session after guard even for an already satisfied archive", async () => {
    const original = auth.getSession.bind(auth);
    for (const archived of [false, true]) {
      const row = await draft();
      if (archived) expect((await archiveProperty(row.id)).status).toBe(204);
      const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
      for (const change of ["grant", "role", "revocation", "expiry", "disabled"]) {
        const key = "archive-live-" + archived + change;
        await account(key);
        const session = await original(tokens[key]);
        const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
          const ctx = await original(token);
          if (change === "grant") await grant(key, "DENY");
          if (change === "role")
            await db.internalUser.update({
              where: { id: actors[key].id },
              data: { roleId: actors.agent.roleId },
            });
          if (change === "revocation")
            await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
          if (change === "expiry")
            await db.session.update({
              where: { id: session.id },
              data: {
                createdAt: new Date(Date.now() - 10000),
                expiresAt: new Date(Date.now() - 1000),
              },
            });
          if (change === "disabled")
            await db.internalUser.update({
              where: { id: actors[key].id },
              data: { status: "DISABLED" },
            });
          return ctx;
        });
        try {
          expect((await archiveProperty(row.id, { expectedVersion: 1 }, key)).status).toBe(
            ["grant", "role"].includes(change) ? 403 : 401,
          );
        } finally {
          spy.mockRestore();
        }
      }
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    }
  });

  test("rolls archive fields/version back with failed Audit and arbitrates update versus archive", async () => {
    const row = await draft({ bedrooms: 0, floorLabel: "G" });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    await expect(
      catalog.archiveProperty({
        ...(await actorInput("admin")),
        propertyId: row.id,
        expectedVersion: 1,
        correlationId: "invalid",
      }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.archived" } }),
    ).toBe(0);
    const responses = await Promise.all([
      archiveProperty(row.id, { expectedVersion: 1 }, "admin"),
      putProperty(
        row.id,
        { expectedVersion: 1, snapshot: snapshot(row, { bedrooms: 2 }) },
        "manager",
      ),
    ]);
    expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual(
      responses[0].status === 204 ? [204, 409] : [200, 409],
    );
    const after = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(after.version).toBe(2);
    expect(
      await db.auditEvent.count({
        where: { targetId: row.id, action: { in: ["property.archived", "property.updated"] } },
      }),
    ).toBe(1);
    expect(after.bedrooms).toBe(after.archivedAt ? 0 : 2);
  });

  test("refuses active archive at version exhaustion but does not rewrite an already archived record", async () => {
    const row = await draft();
    await db.property.update({ where: { id: row.id }, data: { version: 2147483647 } });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect((await archiveProperty(row.id, { expectedVersion: 2147483647 })).status).toBe(503);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    const archived = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect((await archiveProperty(row.id, { expectedVersion: 1 })).status).toBe(204);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(archived);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.archived" } }),
    ).toBe(0);
  });

  test("edits every approved fact/context with immutable identity, incremented version and atomic safe Audit", async () => {
    const row = await draft(),
      parent = await project(),
      linked = await building(parent.id),
      nextType = await createType();
    const states = [
      {
        internalName: " Demo updated private name ",
        propertyTypeId: nextType.id.toUpperCase(),
        areaSqm: "123456789012.123456",
        legacyReference: " Demo legacy private ",
        buildingId: linked.id,
      },
      { directProjectId: parent.id, buildingId: null },
      { directProjectId: null, buildingId: null, areaSqm: null, legacyReference: null },
    ];
    let current = row;
    for (const fields of states) {
      const result = await putProperty(
        row.id,
        { expectedVersion: current.version, snapshot: snapshot(current, fields) },
        "superadmin",
      );
      expect(result.status).toBe(200);
      expect(result.headers.get("cache-control")).toBe("no-store");
      const updated = await result.json();
      expect(updated.version).toBe(current.version + 1);
      expect(updated.propertyCode).toBe(row.propertyCode);
      expect(updated.createdAt).toBe(row.createdAt);
      expect(updated.createdById).toBe(row.createdById);
      expect(updated.createdByName).toBe(actors.manager.displayName);
      const stored = await db.property.findUniqueOrThrow({ where: { id: row.id } });
      expect(updated.updatedAt).toBe(stored.updatedAt.toISOString());
      const audit = await db.auditEvent.findFirstOrThrow({
        where: {
          targetId: row.id,
          action: "property.updated",
          correlationId: result.headers.get("x-correlation-id"),
        },
      });
      expect(audit).toMatchObject({
        actorId: actors.superadmin.id,
        actorRoleKey: "superadmin",
        capabilityKey: capability,
        result: "SUCCEEDED",
        occurredAt: stored.updatedAt,
      });
      expect(audit.safeChanges.fromVersion).toBe(current.version);
      expect(audit.safeChanges.toVersion).toBe(updated.version);
      expect(JSON.stringify(audit.safeChanges)).not.toContain("Demo updated private name");
      expect(JSON.stringify(audit.safeChanges)).not.toContain("Demo legacy private");
      current = updated;
    }
    expect(current.project).toBeNull();
    expect(current.building).toBeNull();
    expect(current.areaSqm).toBeNull();
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(3);
  });

  test("treats equivalent exact decimals/trimmed fields as no-op and rejects stale no-op versions", async () => {
    const row = await draft({ areaSqm: "35.1" });
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    const input = {
      expectedVersion: row.version,
      snapshot: snapshot(row, {
        areaSqm: "35.100",
        internalName: " " + row.internalName + " ",
        propertyTypeId: row.propertyType.id.toUpperCase(),
      }),
    };
    const response = await putProperty(row.id, input);
    expect(response.status).toBe(200);
    expect((await response.json()).version).toBe(1);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(0);
    expect((await putProperty(row.id, { ...input, expectedVersion: 2 })).status).toBe(409);
  });

  test("rejects malformed/forged/partial snapshots, missing references and non-JSON transport", async () => {
    const row = await draft(),
      input = { expectedVersion: 1, snapshot: snapshot(row) };
    for (const extra of [
      { propertyCode: "PR-FORGED23" },
      { createdById: actors.admin.id },
      { version: 9 },
      { status: "PUBLISHED" },
    ]) {
      expect((await putProperty(row.id, { ...input, ...extra })).status).toBe(400);
      expect(
        (await putProperty(row.id, { ...input, snapshot: { ...input.snapshot, ...extra } })).status,
      ).toBe(400);
    }
    for (const expectedVersion of [0, -1, 1.5, "1", 2147483648])
      expect((await putProperty(row.id, { ...input, expectedVersion })).status).toBe(400);
    for (const field of ["areaSqm", "legacyReference", "directProjectId", "buildingId"]) {
      const partial = { ...input.snapshot };
      delete partial[field];
      expect((await putProperty(row.id, { ...input, snapshot: partial })).status).toBe(400);
    }
    expect(
      (
        await putProperty(row.id, {
          ...input,
          snapshot: snapshot(row, { directProjectId: randomUUID(), buildingId: randomUUID() }),
        })
      ).status,
    ).toBe(400);
    expect((await putProperty(row.id, input, "admin", "text/plain")).status).toBe(415);
    for (const field of ["propertyTypeId", "directProjectId", "buildingId"])
      expect(
        (
          await putProperty(row.id, {
            ...input,
            snapshot: snapshot(row, { [field]: randomUUID() }),
          })
        ).status,
      ).toBe(404);
    expect((await putProperty(randomUUID(), input)).status).toBe(404);
    expect((await putProperty("bad", input)).status).toBe(400);
    expect(
      (
        await catalog.updateProperty({
          ...input,
          propertyId: row.id,
          ...(await actorInput("admin")),
          propertyCode: "forged",
        })
      ).status,
    ).toBe("invalid-input");
  });

  test("retains archived Type/Building/Project references during other edits but rejects new assignments", async () => {
    const ownType = await createType(),
      parent = await project(),
      linked = await building(parent.id),
      otherBuilding = await building(parent.id);
    let row = await draft({ propertyTypeId: ownType.id, buildingId: linked.id });
    await db.propertyType.update({ where: { id: ownType.id }, data: { archivedAt: new Date() } });
    await db.project.update({ where: { id: parent.id }, data: { archivedAt: new Date() } });
    await db.building.update({ where: { id: linked.id }, data: { archivedAt: new Date() } });
    const retained = await putProperty(row.id, {
      expectedVersion: 1,
      snapshot: snapshot(row, { internalName: "Demo retained archived context" }),
    });
    expect(retained.status).toBe(200);
    row = await retained.json();
    expect(row.propertyType.archived).toBe(true);
    expect(row.building.archived).toBe(true);
    expect(row.project.archived).toBe(true);
    for (const context of [
      { buildingId: otherBuilding.id },
      { buildingId: null, directProjectId: parent.id },
    ])
      expect(
        (
          await putProperty(row.id, {
            expectedVersion: row.version,
            snapshot: snapshot(row, context),
          })
        ).status,
      ).toBe(409);
    const removed = await putProperty(row.id, {
      expectedVersion: row.version,
      snapshot: snapshot(row, { buildingId: null, directProjectId: null }),
    });
    expect(removed.status).toBe(200);
    row = await removed.json();
    const archivedType = await createType();
    await db.propertyType.update({
      where: { id: archivedType.id },
      data: { archivedAt: new Date() },
    });
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: row.version,
          snapshot: snapshot(row, { propertyTypeId: archivedType.id }),
        })
      ).status,
    ).toBe(409);
    const active = await createType();
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: row.version,
          snapshot: snapshot(row, { propertyTypeId: active.id }),
        })
      ).status,
    ).toBe(200);
  });

  test("denies read/update at Catalog boundaries and rechecks live sessions and grants after HTTP guards", async () => {
    const row = await draft(),
      input = { expectedVersion: 1, snapshot: snapshot(row, { internalName: "Demo denied edit" }) };
    for (const [key, status] of [
      [null, 401],
      ["agent", 403],
      ["other", 403],
      ["denied", 403],
    ]) {
      for (const response of [
        await propertyDetail(row.id, key),
        await putProperty(row.id, input, key),
        await putProperty(randomUUID(), input, key),
      ]) {
        expect(response.status).toBe(status);
        expect(await response.text()).not.toContain(row.internalName);
      }
    }
    const original = auth.getSession.bind(auth);
    for (const operation of ["read", "update"])
      for (const change of ["grant", "role", "revocation", "expiry", "disabled"]) {
        const key = "edit-live-" + operation + change;
        await account(key);
        const session = await original(tokens[key]);
        const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
          const context = await original(token);
          if (change === "grant") await grant(key, "DENY");
          if (change === "role")
            await db.internalUser.update({
              where: { id: actors[key].id },
              data: { roleId: actors.agent.roleId },
            });
          if (change === "revocation")
            await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
          if (change === "expiry")
            await db.session.update({
              where: { id: session.id },
              data: {
                createdAt: new Date(Date.now() - 10000),
                expiresAt: new Date(Date.now() - 1000),
              },
            });
          if (change === "disabled")
            await db.internalUser.update({
              where: { id: actors[key].id },
              data: { status: "DISABLED" },
            });
          return context;
        });
        try {
          expect(
            (
              await (operation === "read"
                ? propertyDetail(row.id, key)
                : putProperty(row.id, input, key))
            ).status,
          ).toBe(["grant", "role"].includes(change) ? 403 : 401);
        } finally {
          spy.mockRestore();
        }
      }
    const admin = await actorInput("admin"),
      manager = await actorInput("manager");
    expect(
      (
        await catalog.updateProperty({
          ...input,
          propertyId: row.id,
          ...admin,
          actorSessionId: manager.actorSessionId,
        })
      ).status,
    ).toBe("invalid-session");
    expect(
      (await catalog.readProperty({ ...admin, actorSessionId: manager.actorSessionId }, row.id))
        .status,
    ).toBe("invalid-session");
    expect((await db.property.findUniqueOrThrow({ where: { id: row.id } })).version).toBe(1);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(0);
  });

  test("concurrent editors produce one commit/Audit and one conflict without clobbering facts", async () => {
    const row = await draft();
    const responses = await Promise.all(
      ["manager", "superadmin"].map((key) =>
        putProperty(
          row.id,
          { expectedVersion: 1, snapshot: snapshot(row, { internalName: "Demo winner " + key }) },
          key,
        ),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    const stored = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(stored.version).toBe(2);
    expect(stored.internalName).toBe(
      "Demo winner " + (responses[0].status === 200 ? "manager" : "superadmin"),
    );
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(1);
  });

  test("rolls back facts/version/context and parent metadata if the update Audit fails", async () => {
    const row = await draft(),
      parent = await project(),
      linked = await building(parent.id);
    const before = await db.property.findUniqueOrThrow({ where: { id: row.id } }),
      parentBefore = await db.building.findUniqueOrThrow({ where: { id: linked.id } });
    await expect(
      catalog.updateProperty({
        expectedVersion: 1,
        snapshot: snapshot(row, { buildingId: linked.id, internalName: "Demo edit rollback" }),
        propertyId: row.id,
        ...(await actorInput("admin")),
        correlationId: "bad",
      }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(before);
    expect(await db.building.findUniqueOrThrow({ where: { id: linked.id } })).toEqual(parentBefore);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(0);
  });

  test("rejects archived edits and version exhaustion while allowing current-version no-op at maximum", async () => {
    const row = await draft();
    await db.property.update({ where: { id: row.id }, data: { version: 2147483647 } });
    expect(
      (await putProperty(row.id, { expectedVersion: 2147483647, snapshot: snapshot(row) })).status,
    ).toBe(200);
    expect(
      (
        await putProperty(row.id, {
          expectedVersion: 2147483647,
          snapshot: snapshot(row, { internalName: "Demo exhausted" }),
        })
      ).status,
    ).toBe(503);
    await db.property.update({ where: { id: row.id }, data: { archivedAt: new Date() } });
    expect((await propertyDetail(row.id)).status).toBe(404);
    expect(
      (await putProperty(row.id, { expectedVersion: 2147483647, snapshot: snapshot(row) })).status,
    ).toBe(409);
    expect(
      await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
    ).toBe(0);
  });

  test("waits for concurrent reference archive/move and validates the locked hierarchy before editing", async () => {
    for (const scenario of [
      "direct-project-archive",
      "indirect-project-archive",
      "building-archive",
      "building-move",
    ]) {
      const row = await draft(),
        parent = await project(),
        linked = await building(parent.id),
        destination = scenario === "building-move" ? await project() : null;
      let release, locked;
      const ready = new Promise((r) => (locked = r)),
        hold = new Promise((r) => (release = r));
      const change = db.$transaction(async (tx) => {
        if (scenario.startsWith("building"))
          await tx.$queryRaw`SELECT id FROM buildings WHERE id=${linked.id}::uuid FOR UPDATE`;
        else await tx.$queryRaw`SELECT id FROM projects WHERE id=${parent.id}::uuid FOR UPDATE`;
        locked();
        await hold;
        if (scenario === "building-move")
          await tx.building.update({
            where: { id: linked.id },
            data: { projectId: destination.id },
          });
        else if (scenario === "building-archive")
          await tx.building.update({ where: { id: linked.id }, data: { archivedAt: new Date() } });
        else
          await tx.project.update({ where: { id: parent.id }, data: { archivedAt: new Date() } });
      });
      await ready;
      let completed = false;
      const edit = putProperty(row.id, {
        expectedVersion: 1,
        snapshot: snapshot(
          row,
          scenario === "direct-project-archive"
            ? { directProjectId: parent.id }
            : { buildingId: linked.id },
        ),
      }).then((r) => {
        completed = true;
        return r;
      });
      try {
        await setTimeout(100);
        expect(completed).toBe(false);
      } finally {
        release();
      }
      await change;
      const response = await edit;
      expect(response.status, scenario).toBe(scenario === "building-move" ? 200 : 409);
      if (scenario === "building-move")
        expect((await response.json()).project.id).toBe(destination.id);
      else {
        expect((await db.property.findUniqueOrThrow({ where: { id: row.id } })).version).toBe(1);
        expect(
          await db.auditEvent.count({ where: { targetId: row.id, action: "property.updated" } }),
        ).toBe(0);
      }
    }
  });

  async function project() {
    const response = await request(
      "admin",
      { nameTh: "Demo โครงการบริบท", nameEn: "Demo context project" },
      "",
      "/api/v1/admin/projects",
    );
    expect(response.status).toBe(201);
    return response.json();
  }
  async function building(projectId = null) {
    const response = await request(
      "admin",
      { nameTh: "Demo อาคารบริบท", nameEn: "Demo context building", projectId },
      "",
      "/api/v1/admin/buildings",
    );
    expect(response.status).toBe(201);
    return response.json();
  }
  const contextChoices = (key, kind, query = "?pageSize=100") =>
    request(key, undefined, query, `/api/v1/admin/properties/${kind}-choices`);

  test("creates all four context modes, derives Project from Building and records only normalized references", async () => {
    const parent = await project(),
      linked = await building(parent.id),
      alone = await building();
    for (const [input, projectId, buildingId] of [
      [{}, null, null],
      [{ directProjectId: parent.id.toUpperCase() }, parent.id, null],
      [{ buildingId: linked.id.toUpperCase() }, parent.id, linked.id],
      [{ buildingId: alone.id }, null, alone.id],
    ]) {
      const response = await request("manager", body(input));
      expect(response.status).toBe(201);
      const record = await response.json();
      expect(record.project?.id ?? null).toBe(projectId);
      expect(record.building?.id ?? null).toBe(buildingId);
      if (projectId)
        expect(record.project).toEqual({
          id: parent.id,
          projectCode: parent.projectCode,
          nameTh: parent.nameTh,
          nameEn: parent.nameEn,
          archived: false,
        });
      if (buildingId)
        expect(record.building).toEqual({
          id: buildingId,
          buildingCode: (buildingId === linked.id ? linked : alone).buildingCode,
          nameTh: linked.nameTh,
          nameEn: linked.nameEn,
          archived: false,
        });
      const stored = await db.property.findUniqueOrThrow({ where: { id: record.id } });
      expect(stored.directProjectId).toBe(buildingId ? null : projectId);
      expect(stored.buildingId).toBe(buildingId);
      const events = await db.auditEvent.findMany({
        where: { targetId: record.id, action: "property.created" },
      });
      expect(events).toHaveLength(1);
      expect(events[0].safeChanges).toEqual({
        propertyCode: record.propertyCode,
        propertyTypeId: type.id,
        directProjectId: stored.directProjectId,
        buildingId,
      });
    }
    const list = await (await request("admin", undefined, "?pageSize=100")).json();
    expect(
      list.items.some((row) => row.building?.id === linked.id && row.project?.id === parent.id),
    ).toBe(true);
  });

  test("rejects conflicting, forged, missing and archived contexts without inserting records", async () => {
    const parent = await project(),
      linked = await building(parent.id);
    const before = await db.property.count();
    for (const extra of [
      { directProjectId: parent.id, buildingId: linked.id },
      { directProjectId: "bad" },
      { buildingId: "bad" },
      { projectId: parent.id },
      { project: parent },
      { building: linked },
    ])
      expect((await request("admin", body(extra))).status).toBe(400);
    for (const extra of [{ directProjectId: randomUUID() }, { buildingId: randomUUID() }])
      expect((await request("admin", body(extra))).status).toBe(404);
    await db.project.update({ where: { id: parent.id }, data: { archivedAt: new Date() } });
    expect((await request("admin", body({ directProjectId: parent.id }))).status).toBe(409);
    expect((await request("admin", body({ buildingId: linked.id }))).status).toBe(409);
    const alone = await building();
    await db.building.update({ where: { id: alone.id }, data: { archivedAt: new Date() } });
    expect((await request("admin", body({ buildingId: alone.id }))).status).toBe(409);
    expect(await db.property.count()).toBe(before);
    // Explicit nulls retain the old standalone intake contract.
    expect((await request("admin", body({ directProjectId: null, buildingId: null }))).status).toBe(
      201,
    );
    const actor = await actorInput("manager");
    expect(
      (
        await catalog.createProperty({
          ...body({ directProjectId: parent.id, buildingId: linked.id }),
          ...actor,
        })
      ).status,
    ).toBe("invalid-input");
  });

  test("choices exclude archived parents while existing context labels remain current and private", async () => {
    const parent = await project(),
      linked = await building(parent.id),
      alone = await building();
    const direct = await (await request("admin", body({ directProjectId: parent.id }))).json();
    const attached = await (await request("admin", body({ buildingId: linked.id }))).json();
    const initial = await contextChoices("manager", "building");
    expect(initial.status).toBe(200);
    expect(initial.headers.get("cache-control")).toBe("no-store");
    const initialPage = await initial.json();
    expect(initialPage.items.find((row) => row.id === linked.id)).toEqual({
      id: linked.id,
      buildingCode: linked.buildingCode,
      nameTh: linked.nameTh,
      nameEn: linked.nameEn,
      project: {
        id: parent.id,
        projectCode: parent.projectCode,
        nameTh: parent.nameTh,
        nameEn: parent.nameEn,
      },
    });
    expect(initialPage.items.find((row) => row.id === alone.id)?.project).toBeNull();
    await db.project.update({
      where: { id: parent.id },
      data: { nameTh: "Demo ชื่อโครงการปัจจุบัน", archivedAt: new Date() },
    });
    await db.building.update({
      where: { id: linked.id },
      data: { nameTh: "Demo ชื่ออาคารปัจจุบัน", archivedAt: new Date() },
    });
    for (const kind of ["project", "building"]) {
      const response = await contextChoices("manager", kind);
      expect(response.status).toBe(200);
      const page = await response.json();
      expect(
        page.items.some((row) => row.id === (kind === "project" ? parent.id : linked.id)),
      ).toBe(false);
      for (const item of page.items) {
        expect(Object.keys(item).sort()).toEqual(
          (kind === "project"
            ? ["id", "projectCode", "nameTh", "nameEn"]
            : ["id", "buildingCode", "nameTh", "nameEn", "project"]
          ).sort(),
        );
      }
    }
    const list = await (await request("manager", undefined, "?pageSize=100")).json();
    for (const id of [direct.id, attached.id])
      expect(list.items.find((row) => row.id === id).project).toMatchObject({
        id: parent.id,
        nameTh: "Demo ชื่อโครงการปัจจุบัน",
        archived: true,
      });
    expect(list.items.find((row) => row.id === attached.id).building).toMatchObject({
      id: linked.id,
      nameTh: "Demo ชื่ออาคารปัจจุบัน",
      archived: true,
    });
    expect(
      (await db.property.findUniqueOrThrow({ where: { id: attached.id } })).archivedAt,
    ).toBeNull();
    const activeInArchived = await building();
    // Parent fixture change has no Property references; choices must inspect indirect eligibility too.
    await db.building.update({
      where: { id: activeInArchived.id },
      data: { projectId: parent.id },
    });
    expect(
      (await (await contextChoices("admin", "building")).json()).items.some(
        (row) => row.id === activeInArchived.id,
      ),
    ).toBe(false);
  });

  test("context choices enforce live Catalog authorization and bounded deterministic pagination", async () => {
    for (const kind of ["project", "building"]) {
      for (const [key, status] of [
        [undefined, 401],
        ["agent", 403],
        ["other", 403],
        ["denied", 403],
      ])
        expect((await contextChoices(key, kind)).status).toBe(status);
      for (const query of [
        "?page=0",
        "?page=1001",
        "?pageSize=11",
        "?page=1&page=2",
        "?search=Demo",
      ])
        expect((await contextChoices("admin", kind, query)).status).toBe(400);
      const where =
        kind === "project"
          ? { archivedAt: null }
          : { archivedAt: null, OR: [{ projectId: null }, { project: { archivedAt: null } }] };
      const expected = await db[kind].findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 10,
      });
      const page = await (await contextChoices("manager", kind, "?pageSize=10")).json();
      expect(page.items.map((row) => row.id)).toEqual(expected.map((row) => row.id));
      expect(page.totalItems).toBe(await db[kind].count({ where }));
      expect(
        (await (await contextChoices("admin", kind, "?page=1000&pageSize=10")).json()).items,
      ).toEqual([]);
      const original = auth.getSession.bind(auth);
      const key = "context-live-" + kind;
      await account(key);
      const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
        const session = await original(token);
        await grant(key, "DENY");
        return session;
      });
      try {
        expect((await contextChoices(key, kind)).status).toBe(403);
      } finally {
        spy.mockRestore();
      }
      await expect(
        catalog[kind === "project" ? "projectChoices" : "buildingChoices"](
          await actorInput("admin"),
          { page: 0, pageSize: 25 },
        ),
      ).resolves.toMatchObject({ status: "invalid-input" });
    }
    const before = await db.property.count();
    expect((await request("agent", body({ buildingId: randomUUID() }))).status).toBe(403);
    expect(await db.property.count()).toBe(before);
  });

  test("rolls back linked intake and its Building fence when audit fails; parallel actors can link the same Building", async () => {
    const parent = await project(),
      linked = await building(parent.id);
    const before = await db.building.findUniqueOrThrow({ where: { id: linked.id } });
    const marker = "Demo linked rollback " + randomUUID();
    await expect(
      catalog.createProperty({
        ...body({ internalName: marker, buildingId: linked.id }),
        ...(await actorInput("manager")),
        correlationId: "bad",
      }),
    ).rejects.toThrow();
    expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
    expect(await db.building.findUniqueOrThrow({ where: { id: linked.id } })).toEqual(before);
    const responses = await Promise.all([
      request("manager", body({ buildingId: linked.id })),
      request("superadmin", body({ buildingId: linked.id })),
    ]);
    expect(responses.map((r) => r.status)).toEqual([201, 201]);
    expect(await db.building.findUniqueOrThrow({ where: { id: linked.id } })).toEqual(before);
    for (const response of responses) {
      const row = await response.json();
      expect(
        await db.auditEvent.count({ where: { targetId: row.id, action: "property.created" } }),
      ).toBe(1);
    }
    await expect(
      db.building.update({ where: { id: linked.id }, data: { projectId: null } }),
    ).rejects.toThrow();
  });

  test("waits for concurrent context archive or Building move and validates the locked current hierarchy", async () => {
    for (const scenario of [
      "direct-project-archive",
      "indirect-project-archive",
      "building-archive",
      "building-move",
    ]) {
      const parent = await project(),
        destination = scenario === "building-move" ? await project() : null;
      const linked = await building(parent.id);
      let release, locked;
      const ready = new Promise((resolve) => (locked = resolve)),
        hold = new Promise((resolve) => (release = resolve));
      const change = db.$transaction(async (tx) => {
        if (scenario.startsWith("building"))
          await tx.$queryRaw`SELECT id FROM buildings WHERE id=${linked.id}::uuid FOR UPDATE`;
        else await tx.$queryRaw`SELECT id FROM projects WHERE id=${parent.id}::uuid FOR UPDATE`;
        locked();
        await hold;
        if (scenario === "building-move")
          await tx.building.update({
            where: { id: linked.id },
            data: { projectId: destination.id },
          });
        else if (scenario === "building-archive")
          await tx.building.update({ where: { id: linked.id }, data: { archivedAt: new Date() } });
        else
          await tx.project.update({ where: { id: parent.id }, data: { archivedAt: new Date() } });
      });
      await ready;
      let completed = false;
      const marker = "Demo context race " + randomUUID();
      const creation = request(
        "manager",
        body({
          internalName: marker,
          ...(scenario === "direct-project-archive"
            ? { directProjectId: parent.id }
            : { buildingId: linked.id }),
        }),
      ).then((response) => {
        completed = true;
        return response;
      });
      try {
        await setTimeout(100);
        expect(completed).toBe(false);
      } finally {
        release();
      }
      await change;
      const response = await creation;
      expect(response.status, scenario).toBe(scenario === "building-move" ? 201 : 409);
      if (scenario === "building-move")
        expect((await response.json()).project.id).toBe(destination.id);
      else expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
    }
  });
});
