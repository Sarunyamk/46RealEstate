import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261215023000_property_edit_version";
describe.skipIf(!databaseUrl)("Property edit version schema", () => {
  let db, creator, type;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo version creator",
        role: { create: { key: randomUUID() } },
      },
    });
    type = await db.propertyType.create({
      data: {
        key: "fixture-" + randomUUID(),
        group: "RESIDENTIAL",
        nameTh: "Demo เวอร์ชัน",
        nameEn: "Demo version type",
        createdById: creator.id,
      },
    });
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  const data = (extra = {}) => ({
    propertyCode: "TEST-VERSION-" + randomUUID(),
    internalName: "Demo version Property",
    propertyTypeId: type.id,
    createdById: creator.id,
    ...extra,
  });

  test("defaults ORM and SQL intake to a required positive integer version", async () => {
    expect((await db.property.create({ data: data() })).version).toBe(1);
    const id = randomUUID();
    await db.$executeRaw`INSERT INTO properties (id,property_code,internal_name,property_type_id,created_by_id,updated_at)
      VALUES (${id}::uuid,${"TEST-VERSION-" + randomUUID()},'Demo SQL version',${type.id}::uuid,${creator.id}::uuid,CURRENT_TIMESTAMP)`;
    expect((await db.property.findUniqueOrThrow({ where: { id } })).version).toBe(1);
    for (const version of [0, -1])
      await expect(db.property.create({ data: data({ version }) })).rejects.toThrow(
        /chk_properties_version_positive/,
      );
    await expect(
      db.$executeRaw`UPDATE properties SET version=NULL WHERE id=${id}::uuid`,
    ).rejects.toThrow(/version/);
    const [column] =
      await db.$queryRaw`SELECT data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' AND table_name='properties' AND column_name='version'`;
    expect(column).toEqual({ data_type: "integer", is_nullable: "NO", column_default: "1" });
  });

  test("allows exactly one concurrent compare-and-increment and leaves stale writes untouched", async () => {
    const row = await db.property.create({ data: data({ areaSqm: "123456789012.123456" }) });
    const attempts = await Promise.all(
      ["A", "B"].map((name) =>
        db.property.updateMany({
          where: { id: row.id, version: 1 },
          data: { internalName: "Demo writer " + name, version: { increment: 1 } },
        }),
      ),
    );
    expect(attempts.map((result) => result.count).sort()).toEqual([0, 1]);
    const winner = await db.property.findUniqueOrThrow({ where: { id: row.id } });
    expect(winner.version).toBe(2);
    expect(winner.internalName).toBe("Demo writer " + (attempts[0].count ? "A" : "B"));
    expect(winner.areaSqm.toFixed(6)).toBe("123456789012.123456");
    expect(winner.createdById).toBe(row.createdById);
    expect(winner.createdAt).toEqual(row.createdAt);
    expect(winner.propertyCode).toBe(row.propertyCode);
    expect(
      (
        await db.property.updateMany({
          where: { id: row.id, version: 1 },
          data: { internalName: "Demo stale", version: { increment: 1 } },
        })
      ).count,
    ).toBe(0);
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(winner);
  });

  test("rolls the counter and facts back when a transaction's Audit write fails", async () => {
    const before = await db.property.create({ data: data() });
    await expect(
      db.$transaction(async (tx) => {
        expect(
          (
            await tx.property.updateMany({
              where: { id: before.id, version: 1 },
              data: { internalName: "Demo rollback", version: { increment: 1 } },
            })
          ).count,
        ).toBe(1);
        await tx.auditEvent.create({
          data: {
            actorId: creator.id,
            action: "fixture.property.edit",
            targetType: "Property",
            targetId: before.id,
            result: "SUCCEEDED",
            correlationId: "bad",
          },
        });
      }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: before.id } })).toEqual(before);
    expect(await db.auditEvent.count({ where: { targetId: before.id } })).toBe(0);
    await db.$transaction(async (tx) => {
      expect(
        (
          await tx.property.updateMany({
            where: { id: before.id, version: 1 },
            data: { internalName: "Demo committed", version: { increment: 1 } },
          })
        ).count,
      ).toBe(1);
      await tx.auditEvent.create({
        data: {
          actorId: creator.id,
          action: "fixture.property.edit",
          targetType: "Property",
          targetId: before.id,
          result: "SUCCEEDED",
          correlationId: randomUUID(),
        },
      });
    });
    expect((await db.property.findUniqueOrThrow({ where: { id: before.id } })).version).toBe(2);
    expect(await db.auditEvent.count({ where: { targetId: before.id } })).toBe(1);
  });

  test("rejects invalid updates and Int32 counter overflow without changing the row", async () => {
    const before = await db.property.create({ data: data({ version: 2147483647 }) });
    for (const version of [-1, 0, { increment: 1 }]) {
      await expect(
        db.property.update({
          where: { id: before.id },
          data: { version, internalName: "Demo rejected" },
        }),
      ).rejects.toThrow();
      expect(await db.property.findUniqueOrThrow({ where: { id: before.id } })).toEqual(before);
    }
  });

  test("upgrades prior-schema contexts and archived Properties without changing any existing values", async () => {
    expect(process.env.PG_BIN).toBeTruthy();
    const url = new URL(databaseUrl);
    expect(url.pathname).toBe("/realestate_test");
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    const schema = "version_upgrade_" + randomUUID().replaceAll("-", "");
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
        project = randomUUID(),
        building = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${role}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${user}','version-upgrade@example.test','Demo upgrade','${role}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','version-upgrade','RESIDENTIAL','Demo','Demo','${user}',CURRENT_TIMESTAMP);
        INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES('${project}','PJ-23456789','Demo','Demo','${user}',CURRENT_TIMESTAMP);
        INSERT INTO buildings(id,building_code,name_th,name_en,project_id,created_by_id,updated_at) VALUES('${building}','BL-23456789','Demo','Demo','${project}','${user}',CURRENT_TIMESTAMP);
        INSERT INTO properties(id,property_code,internal_name,property_type_id,direct_project_id,building_id,area_sqm,created_by_id,updated_at,archived_at) VALUES
        ('${randomUUID()}','TEST-VERSION-ALONE','Demo','${typeId}',NULL,NULL,123456789012.123456,'${user}','2020-01-01',NULL),
        ('${randomUUID()}','TEST-VERSION-PROJECT','Demo','${typeId}','${project}',NULL,NULL,'${user}','2020-01-01',NULL),
        ('${randomUUID()}','TEST-VERSION-BUILDING','Demo','${typeId}',NULL,'${building}',1.234567,'${user}','2020-01-01','2021-01-01');
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${randomUUID()}','${user}','fixture.before.version','Project','${project}','SUCCEEDED','${randomUUID()}',CURRENT_TIMESTAMP);`,
      );
      const snapshot = async (omitVersion = false) => ({
        properties: await db.$queryRawUnsafe(
          `SELECT id,(to_jsonb(p)${omitVersion ? "-'version'" : ""})::text AS row FROM "${schema}".properties p ORDER BY id`,
        ),
        parents: await db.$queryRawUnsafe(
          `SELECT (SELECT jsonb_agg(to_jsonb(p))::text FROM "${schema}".projects p) AS projects,(SELECT jsonb_agg(to_jsonb(b))::text FROM "${schema}".buildings b) AS buildings,(SELECT count(*)::int FROM "${schema}".audit_events) AS audits`,
        ),
      });
      const before = await snapshot();
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(await snapshot(true)).toEqual(before);
      const rows = await db.$queryRawUnsafe(`SELECT version FROM "${schema}".properties`);
      expect(rows).toHaveLength(3);
      expect(rows.every((row) => row.version === 1)).toBe(true);
      expect(() => execute([], "UPDATE properties SET version=0")).toThrow();
      expect(await snapshot(true)).toEqual(before);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
