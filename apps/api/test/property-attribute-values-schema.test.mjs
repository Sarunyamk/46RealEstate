import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient, Prisma } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261215070000_property_attribute_values";
describe.skipIf(!databaseUrl)("Property Attribute Value storage", () => {
  let db, creator, type, otherType;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo attribute value creator",
        role: { create: { key: randomUUID() } },
      },
    });
    const makeType = () =>
      db.propertyType.create({
        data: {
          key: "fixture-" + randomUUID(),
          group: "RESIDENTIAL",
          nameTh: "Demo ประเภทข้อมูลเพิ่มเติม",
          nameEn: "Demo attribute subject",
          createdById: creator.id,
        },
      });
    type = await makeType();
    otherType = await makeType();
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  const property = () =>
    db.property.create({
      data: {
        propertyCode: "TEST-VALUE-" + randomUUID(),
        internalName: "Demo attributes",
        propertyTypeId: type.id,
        createdById: creator.id,
      },
    });
  async function definition(dataType = "TEXT", types = [type.id]) {
    const root = await db.attributeDefinition.create({
      data: {
        key: "fixture-" + randomUUID(),
        createdById: creator.id,
      },
    });
    const version = await db.attributeDefinitionVersion.create({
      data: {
        definitionId: root.id,
        version: 1,
        dataType,
        labelTh: "Demo หัวข้อเดิม",
        labelEn: "Demo original field",
        createdById: creator.id,
        propertyTypes: { create: types.map((propertyTypeId) => ({ propertyTypeId })) },
      },
    });
    return { root, version };
  }
  const data = (subject, field, value = "Demo value") => ({
    propertyId: subject.id,
    definitionId: field.root.id,
    definitionVersionId: field.version.id,
    value,
    createdById: creator.id,
  });
  const retire = (tx, row, at = new Date(Date.now() + 1000)) =>
    tx.propertyAttributeValue.update({
      where: { id: row.id },
      data: { retiredAt: at, updatedAt: at },
    });

  test("stores explicit payloads with exact version identity, unknown by absence and timestamps", async () => {
    const subject = await property();
    expect(await db.propertyAttributeValue.count({ where: { propertyId: subject.id } })).toBe(0);
    for (const [kind, value] of [
      ["TEXT", "Demo สวนและพื้นที่ส่วนกลาง"],
      ["NUMBER", "12345678901234567890.123456789"],
      ["BOOLEAN", false],
      ["SINGLE_SELECT", "garden"],
      ["MULTI_SELECT", ["garden", "pool"]],
      ["DATE", "2026-12-15"],
    ]) {
      const field = await definition(kind);
      const row = await db.propertyAttributeValue.create({ data: data(subject, field, value) });
      expect(row).toMatchObject({
        value,
        definitionVersionId: field.version.id,
        definitionId: field.root.id,
        retiredAt: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    }
    expect(await db.property.findUniqueOrThrow({ where: { id: subject.id } })).toEqual(subject);
  });

  test("pins saved values to old labels/options after definition revision/deprecation", async () => {
    const subject = await property(),
      field = await definition("SINGLE_SELECT");
    await db.attributeOption.create({
      data: {
        versionId: field.version.id,
        key: "garden",
        labelTh: "Demo สวน",
        labelEn: "Demo garden",
      },
    });
    const row = await db.propertyAttributeValue.create({ data: data(subject, field, "garden") });
    const before = await db.propertyAttributeValue.findUniqueOrThrow({
      where: { id: row.id },
      include: { definitionVersion: { include: { options: true } } },
    });
    const newer = await db.attributeDefinitionVersion.create({
      data: {
        definitionId: field.root.id,
        version: 2,
        dataType: "SINGLE_SELECT",
        labelTh: "Demo หัวข้อใหม่",
        labelEn: "Demo new label",
        createdById: creator.id,
        propertyTypes: { create: { propertyTypeId: type.id } },
        options: { create: { key: "pool", labelTh: "Demo สระ", labelEn: "Demo pool" } },
      },
    });
    await db.attributeDefinition.update({
      where: { id: field.root.id },
      data: { deprecatedAt: new Date() },
    });
    expect(
      await db.propertyAttributeValue.findUniqueOrThrow({
        where: { id: row.id },
        include: { definitionVersion: { include: { options: true } } },
      }),
    ).toEqual(before);
    await expect(
      db.propertyAttributeValue.create({
        data: {
          ...data(subject, field, "pool"),
          definitionVersionId: newer.id,
        },
      }),
    ).rejects.toThrow(/uq_property_attribute_values_current/);
    await db.$transaction(async (tx) => {
      await retire(tx, row);
      await tx.propertyAttributeValue.create({
        data: {
          ...data(subject, field, "pool"),
          definitionVersionId: newer.id,
        },
      });
    });
    expect(await db.propertyAttributeValue.count({ where: { propertyId: subject.id } })).toBe(2);
    expect(
      await db.propertyAttributeValue.count({ where: { propertyId: subject.id, retiredAt: null } }),
    ).toBe(1);
  });

  test("keeps payload/identity/history immutable and prevents reactivation or physical deletion", async () => {
    const subject = await property(),
      field = await definition();
    const row = await db.propertyAttributeValue.create({ data: data(subject, field) });
    for (const change of [
      { value: "changed" },
      { definitionId: randomUUID() },
      { createdById: randomUUID() },
      { propertyId: randomUUID() },
      { createdAt: new Date(0) },
      { updatedAt: new Date() },
    ])
      await expect(
        db.propertyAttributeValue.update({ where: { id: row.id }, data: change }),
      ).rejects.toThrow(/immutable/);
    const retirementTime = new Date(Date.now() + 1000);
    await expect(
      db.propertyAttributeValue.update({
        where: { id: row.id },
        data: {
          value: "changed during retirement",
          retiredAt: retirementTime,
          updatedAt: retirementTime,
        },
      }),
    ).rejects.toThrow(/immutable/);
    const historical = await retire(db, row);
    await expect(
      db.propertyAttributeValue.update({ where: { id: row.id }, data: { retiredAt: null } }),
    ).rejects.toThrow(/immutable/);
    await expect(db.propertyAttributeValue.delete({ where: { id: row.id } })).rejects.toThrow(
      /cannot be deleted/,
    );
    expect(await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: row.id } })).toEqual(
      historical,
    );
    await expect(db.property.delete({ where: { id: subject.id } })).rejects.toThrow();
    await db.attributeTypeAssignment.deleteMany({ where: { versionId: field.version.id } });
    await expect(
      db.attributeDefinitionVersion.delete({ where: { id: field.version.id } }),
    ).rejects.toThrow(/property_attribute_values_definition_version_id_definition_fkey/);
  });

  test("rejects mismatched version identity, missing references, malformed envelopes and invalid retirement", async () => {
    const subject = await property(),
      field = await definition(),
      other = await definition();
    for (const changes of [
      { definitionId: other.root.id },
      { propertyId: randomUUID() },
      { createdById: randomUUID() },
      { value: Prisma.JsonNull },
      { value: {} },
      { value: 0 },
      { value: [true] },
      { value: [["garden"]] },
      { value: Array(51).fill("garden") },
      { value: "x".repeat(65537) },
      { retiredAt: new Date() },
    ])
      await expect(
        db.propertyAttributeValue.create({ data: { ...data(subject, field), ...changes } }),
      ).rejects.toThrow();
    const row = await db.propertyAttributeValue.create({
      data: data(subject, field, "Demo valid text"),
    });
    await expect(retire(db, row, new Date(0))).rejects.toThrow(
      /chk_property_attribute_values_times/,
    );
    expect(await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: row.id } })).toEqual(
      row,
    );
  });

  test("requires retirement before an incompatible type change; changing back does not restore history", async () => {
    const subject = await property(),
      field = await definition();
    const row = await db.propertyAttributeValue.create({ data: data(subject, field) });
    await expect(
      db.property.update({ where: { id: subject.id }, data: { propertyTypeId: otherType.id } }),
    ).rejects.toThrow(/Retire non-applicable/);
    await db.$transaction(async (tx) => {
      await retire(tx, row);
      await tx.property.update({
        where: { id: subject.id },
        data: { propertyTypeId: otherType.id },
      });
    });
    await expect(db.propertyAttributeValue.create({ data: data(subject, field) })).rejects.toThrow(
      /applicable definition/,
    );
    await db.property.update({ where: { id: subject.id }, data: { propertyTypeId: type.id } });
    expect(
      await db.propertyAttributeValue.count({ where: { propertyId: subject.id, retiredAt: null } }),
    ).toBe(0);
    expect(
      await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: row.id } }),
    ).toMatchObject({ value: row.value, retiredAt: expect.any(Date) });
    const replacement = await db.propertyAttributeValue.create({ data: data(subject, field) });
    expect(replacement.id).not.toBe(row.id);
    const shared = await definition("BOOLEAN", [type.id, otherType.id]);
    const sharedRow = await db.propertyAttributeValue.create({
      data: data(subject, shared, false),
    });
    await retire(db, replacement);
    await db.property.update({ where: { id: subject.id }, data: { propertyTypeId: otherType.id } });
    expect(
      await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: sharedRow.id } }),
    ).toEqual(sharedRow);
    await db.property.update({ where: { id: subject.id }, data: { archivedAt: new Date() } });
    expect(
      await db.propertyAttributeValue.findUniqueOrThrow({ where: { id: sharedRow.id } }),
    ).toEqual(sharedRow);
    await expect(
      db.propertyAttributeValue.create({ data: data(subject, shared, true) }),
    ).rejects.toThrow(/active subject/);
  });

  test("serializes competing current values and type changes without duplicate or incompatible rows", async () => {
    const subject = await property(),
      field = await definition();
    const writes = await Promise.allSettled(
      ["one", "two"].map((value) =>
        db.propertyAttributeValue.create({ data: data(subject, field, value) }),
      ),
    );
    expect(writes.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(
      await db.propertyAttributeValue.count({ where: { propertyId: subject.id, retiredAt: null } }),
    ).toBe(1);
    const racingSubject = await property();
    const race = await Promise.allSettled([
      db.propertyAttributeValue.create({ data: data(racingSubject, field) }),
      db.property.update({
        where: { id: racingSubject.id },
        data: { propertyTypeId: otherType.id },
      }),
    ]);
    expect(race.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const actual = await db.property.findUniqueOrThrow({ where: { id: racingSubject.id } });
    expect(
      await db.propertyAttributeValue.count({ where: { propertyId: actual.id, retiredAt: null } }),
    ).toBe(actual.propertyTypeId === type.id ? 1 : 0);
  });

  test("fails closed for snapshot-isolated intake/type changes instead of reading stale child rows", async () => {
    const subject = await property(),
      field = await definition();
    for (const isolationLevel of ["RepeatableRead", "Serializable"]) {
      await expect(
        db.$transaction(
          (tx) =>
            tx.propertyAttributeValue.create({
              data: data(subject, field),
            }),
          { isolationLevel },
        ),
      ).rejects.toThrow(/require ReadCommitted/);
      await expect(
        db.$transaction(
          (tx) =>
            tx.property.update({
              where: { id: subject.id },
              data: { propertyTypeId: otherType.id },
            }),
          { isolationLevel },
        ),
      ).rejects.toThrow(/require ReadCommitted/);
    }
    expect(await db.propertyAttributeValue.count({ where: { propertyId: subject.id } })).toBe(0);
    expect(await db.property.findUniqueOrThrow({ where: { id: subject.id } })).toEqual(subject);
  });

  test("rolls back retirement/replacement, Property version and Audit together on failure", async () => {
    const subject = await property(),
      field = await definition();
    const row = await db.propertyAttributeValue.create({ data: data(subject, field) });
    const mutate = (correlationId) =>
      db.$transaction(async (tx) => {
        await retire(tx, row);
        await tx.propertyAttributeValue.create({ data: data(subject, field, "replacement") });
        await tx.property.update({
          where: { id: subject.id },
          data: { version: { increment: 1 } },
        });
        await tx.auditEvent.create({
          data: {
            actorId: creator.id,
            action: "fixture.property.attributes",
            targetType: "Property",
            targetId: subject.id,
            result: "SUCCEEDED",
            correlationId,
          },
        });
      });
    await expect(mutate("invalid")).rejects.toThrow();
    expect(await db.propertyAttributeValue.findMany({ where: { propertyId: subject.id } })).toEqual(
      [row],
    );
    expect(await db.property.findUniqueOrThrow({ where: { id: subject.id } })).toEqual(subject);
    expect(await db.auditEvent.count({ where: { targetId: subject.id } })).toBe(0);
    await mutate(randomUUID());
    expect(await db.propertyAttributeValue.count({ where: { propertyId: subject.id } })).toBe(2);
    expect(
      await db.propertyAttributeValue.count({ where: { propertyId: subject.id, retiredAt: null } }),
    ).toBe(1);
    expect(await db.property.findUniqueOrThrow({ where: { id: subject.id } })).toMatchObject({
      version: 2,
    });
    expect(await db.auditEvent.count({ where: { targetId: subject.id } })).toBe(1);
  });

  test("upgrades the preceding schema with existing records unchanged and no invented values", async () => {
    const url = new URL(databaseUrl);
    expect(url.pathname).toBe("/realestate_test");
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    const schema = "value_upgrade_" + randomUUID().replaceAll("-", "");
    const migrations = fileURLToPath(new URL("../prisma/migrations/", import.meta.url));
    const psql = join(process.env.PG_BIN, process.platform === "win32" ? "psql.exe" : "psql");
    const env = {
      ...process.env,
      PGHOST: url.hostname,
      PGPORT: url.port,
      PGDATABASE: url.pathname.slice(1),
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
      PGOPTIONS: "-c search_path=" + schema,
    };
    const execute = (args, input) =>
      execFileSync(psql, ["-X", "-q", "-v", "ON_ERROR_STOP=1", ...args], {
        env,
        input,
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      });
    await db.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    try {
      for (const entry of readdirSync(migrations, { withFileTypes: true })
        .filter((item) => item.isDirectory() && item.name < migrationName)
        .sort((a, b) => a.name.localeCompare(b.name)))
        execute(["-f", join(migrations, entry.name, "migration.sql")]);
      const role = randomUUID(),
        user = randomUUID(),
        typeId = randomUUID(),
        root = randomUUID(),
        version = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${role}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${user}','values-upgrade@example.test','Demo upgrade','${role}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','values-upgrade','RESIDENTIAL','Demo','Demo','${user}',CURRENT_TIMESTAMP);
        INSERT INTO properties(id,property_code,internal_name,property_type_id,created_by_id,updated_at,area_sqm,bedrooms,bathrooms,floor_label,version) VALUES('${randomUUID()}','TEST-VALUE-UPGRADE','Demo','${typeId}','${user}','2020-01-01',1.123456,0,1,'G',4);
        INSERT INTO attribute_definitions(id,key,created_by_id,updated_at) VALUES('${root}','fixture-values-history','${user}',CURRENT_TIMESTAMP);
        INSERT INTO attribute_definition_versions(id,definition_id,version,data_type,label_th,label_en,created_by_id) VALUES('${version}','${root}',1,'TEXT','Demo','Demo','${user}');
        INSERT INTO attribute_type_assignments(version_id,property_type_id) VALUES('${version}','${typeId}');
        INSERT INTO audit_events(id,actor_id,action,target_type,result,correlation_id) VALUES('${randomUUID()}','${user}','fixture.before.values','Property','SUCCEEDED','${randomUUID()}');`,
      );
      const tables = [
        "properties",
        "property_types",
        "attribute_definitions",
        "attribute_definition_versions",
        "attribute_type_assignments",
        "audit_events",
        "internal_users",
      ];
      const snapshot = async () => {
        const rows = [];
        for (const table of tables)
          rows.push(
            await db.$queryRawUnsafe(
              `SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text)::text AS rows FROM "${schema}"."${table}" t`,
            ),
          );
        return rows;
      };
      const before = await snapshot();
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(await snapshot()).toEqual(before);
      expect(
        await db.$queryRawUnsafe(
          `SELECT count(*)::int AS count FROM "${schema}".property_attribute_values`,
        ),
      ).toEqual([{ count: 0 }]);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
