import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261214030000_property_catalog_root";

describe.skipIf(!databaseUrl)("Property Catalog root schema", () => {
  let db, creator, propertyType;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Catalog schema fixture",
        role: { create: { key: randomUUID() } },
      },
    });
    propertyType = await db.propertyType.create({
      data: {
        key: "fixture-" + randomUUID(),
        group: "RESIDENTIAL",
        nameTh: "ประเภททรัพย์ทดสอบ",
        nameEn: "Catalog fixture type",
        createdById: creator.id,
      },
    });
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  function data(overrides = {}) {
    return {
      propertyCode: "TEST-" + randomUUID(),
      internalName: "Demo ห้องคอนโดรับฝากเดี่ยว",
      propertyTypeId: propertyType.id,
      createdById: creator.id,
      ...overrides,
    };
  }

  test("saves a standalone draft with minimal intake and no building, unit, area or listing", async () => {
    const property = await db.property.create({ data: data() });
    expect(property).toMatchObject({
      internalName: "Demo ห้องคอนโดรับฝากเดี่ยว",
      propertyTypeId: propertyType.id,
      createdById: creator.id,
      areaSqm: null,
      legacyReference: null,
      archivedAt: null,
    });
    expect(property.createdAt).toBeInstanceOf(Date);
    expect(property.updatedAt).toBeInstanceOf(Date);
    const columns = await db.$queryRaw`SELECT column_name, data_type, is_nullable
      FROM information_schema.columns WHERE table_schema='public' AND table_name='properties'`;
    for (const column of ["created_at", "updated_at"])
      expect(columns).toContainEqual({
        column_name: column,
        data_type: "timestamp with time zone",
        is_nullable: "NO",
      });
    await expect(db.$executeRaw`INSERT INTO properties (id,property_code,property_type_id,created_by_id,updated_at)
      VALUES (${randomUUID()}::uuid,${"TEST-" + randomUUID()},${propertyType.id}::uuid,${creator.id}::uuid,CURRENT_TIMESTAMP)`).rejects.toThrow(
      /internal_name/,
    );
  });

  test("keeps decimal area exact, allows later edits and clearing optional intake facts", async () => {
    const start = new Date("2020-01-01T00:00:00Z");
    const property = await db.property.create({
      data: data({ createdAt: start, updatedAt: start }),
    });
    const updated = await db.property.update({
      where: { id: property.id },
      data: {
        internalName: "Demo แก้ไขชื่อภายใน",
        areaSqm: "123456789012.123456",
        legacyReference: "OLD-ROOM-7",
      },
    });
    expect(updated.areaSqm.toFixed(6)).toBe("123456789012.123456");
    expect(updated.updatedAt.getTime()).toBeGreaterThan(start.getTime());
    expect(updated.createdAt).toEqual(start);
    expect(updated.propertyCode).toBe(property.propertyCode);
    const cleared = await db.property.update({
      where: { id: property.id },
      data: { areaSqm: null, legacyReference: null },
    });
    expect(cleared.areaSqm).toBeNull();
    expect(cleared.legacyReference).toBeNull();
  });

  test("rejects blank identity/name/reference and invalid or non-finite area in PostgreSQL", async () => {
    for (const propertyCode of ["", " \t\n", "TEST CODE"])
      await expect(db.property.create({ data: data({ propertyCode }) })).rejects.toThrow(
        /chk_properties_code_not_blank/,
      );
    await expect(db.property.create({ data: data({ internalName: " \t\n" }) })).rejects.toThrow(
      /chk_properties_name_not_blank/,
    );
    await expect(db.property.create({ data: data({ legacyReference: " \t\n" }) })).rejects.toThrow(
      /chk_properties_legacy_reference_not_blank/,
    );
    for (const areaSqm of ["0", "-1"])
      await expect(db.property.create({ data: data({ areaSqm }) })).rejects.toThrow(
        /chk_properties_area_positive_finite/,
      );
    await expect(db.$executeRaw`INSERT INTO properties
      (id,property_code,internal_name,property_type_id,created_by_id,updated_at,area_sqm)
      VALUES (${randomUUID()}::uuid,${"TEST-" + randomUUID()},'Demo NaN',${propertyType.id}::uuid,${creator.id}::uuid,CURRENT_TIMESTAMP,'NaN'::numeric)`).rejects.toThrow(
      /chk_properties_area_positive_finite/,
    );
    await expect(
      db.property.create({ data: data({ areaSqm: "1000000000000" }) }),
    ).rejects.toThrow();
  });

  test("retains archived identity and prevents duplicate code across concurrent inserts", async () => {
    const propertyCode = "TEST-" + randomUUID();
    const results = await Promise.allSettled(
      [1, 2].map(() => db.property.create({ data: data({ propertyCode }) })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected").reason.code).toBe("P2002");
    const property = results.find((r) => r.status === "fulfilled").value;
    const archivedAt = new Date();
    const archived = await db.property.update({ where: { id: property.id }, data: { archivedAt } });
    expect(archived).toMatchObject({
      propertyCode,
      archivedAt,
      createdById: creator.id,
      createdAt: property.createdAt,
    });
    await expect(db.property.create({ data: data({ propertyCode }) })).rejects.toMatchObject({
      code: "P2002",
    });
    const legacyReference = "OLD-shared-" + randomUUID();
    const references = await Promise.all(
      [1, 2].map(() => db.property.create({ data: data({ legacyReference }) })),
    );
    expect(references[0].propertyCode).not.toBe(references[1].propertyCode);
  });

  test("rejects identity/code/creator/creation-time changes while allowing unchanged attribution", async () => {
    const property = await db.property.create({ data: data() });
    const other = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Other catalog fixture",
        roleId: creator.roleId,
      },
    });
    for (const changes of [
      { id: randomUUID() },
      { propertyCode: "TEST-" + randomUUID() },
      { createdById: other.id },
      { createdAt: new Date("2010-01-01") },
    ]) {
      await expect(
        db.property.update({ where: { id: property.id }, data: changes }),
      ).rejects.toThrow(/immutable/);
    }
    await expect(
      db.property.update({
        where: { id: property.id },
        data: {
          propertyCode: property.propertyCode,
          createdById: creator.id,
          createdAt: property.createdAt,
          internalName: "Demo เปลี่ยนชื่อได้",
        },
      }),
    ).resolves.toMatchObject({ id: property.id });
  });

  test("keeps required parent references and prevents deleting a referenced creator or type", async () => {
    await expect(
      db.property.create({ data: data({ propertyTypeId: randomUUID() }) }),
    ).rejects.toMatchObject({ code: "P2003" });
    await expect(
      db.property.create({ data: data({ createdById: randomUUID() }) }),
    ).rejects.toMatchObject({ code: "P2003" });
    await db.property.create({ data: data() });
    await expect(db.propertyType.delete({ where: { id: propertyType.id } })).rejects.toMatchObject({
      code: "P2003",
    });
    await expect(db.internalUser.delete({ where: { id: creator.id } })).rejects.toMatchObject({
      code: "P2003",
    });
  });

  test("upgrades the preceding migrations with existing identity/type/grant/audit data intact", async () => {
    expect(
      process.env.PG_BIN,
      "Run via pnpm test:db with native PostgreSQL available",
    ).toBeTruthy();
    const url = new URL(databaseUrl);
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    expect(url.pathname).toBe("/realestate_test");
    const schema = "catalog_upgrade_" + randomUUID().replaceAll("-", "");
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
    function execute(args, input) {
      execFileSync(psql, ["-X", "-q", "-v", "ON_ERROR_STOP=1", ...args], {
        env,
        input,
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      });
    }
    await db.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    try {
      for (const entry of readdirSync(migrations, { withFileTypes: true })
        .filter((e) => e.isDirectory() && e.name < migrationName)
        .sort((a, b) => a.name.localeCompare(b.name)))
        execute(["-f", join(migrations, entry.name, "migration.sql")]);
      const roleId = randomUUID(),
        userId = randomUUID(),
        typeId = randomUUID(),
        auditId = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${roleId}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${userId}','catalog-upgrade@example.test','Demo upgrade','${roleId}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','upgrade-demo','RESIDENTIAL','Demo','Demo','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO user_grants(user_id,capability_key,effect,updated_at) VALUES('${userId}','property.schema.manage','DENY',CURRENT_TIMESTAMP);
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${auditId}','${userId}','fixture.catalog.before','PropertyType','${typeId}','SUCCEEDED','${auditId}',CURRENT_TIMESTAMP);`,
      );
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      const [retained] = await db.$queryRawUnsafe(
        `SELECT (SELECT count(*) FROM "${schema}".internal_users)::int AS users,(SELECT count(*) FROM "${schema}".property_types)::int AS types,(SELECT effect::text FROM "${schema}".user_grants WHERE user_id='${userId}') AS grant,(SELECT count(*) FROM "${schema}".audit_events)::int AS audits`,
      );
      expect(retained).toEqual({ users: 1, types: 1, grant: "DENY", audits: 1 });
      execute(
        [],
        `INSERT INTO properties(id,property_code,internal_name,property_type_id,created_by_id,updated_at) VALUES('${randomUUID()}','TEST-UPGRADE','Demo standalone','${typeId}','${userId}',CURRENT_TIMESTAMP);`,
      );
      const [result] = await db.$queryRawUnsafe(
        `SELECT count(*)::int AS count FROM "${schema}".properties`,
      );
      expect(result.count).toBe(1);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
