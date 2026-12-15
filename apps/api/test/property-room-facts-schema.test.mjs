import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261215060000_property_room_floor_facts";
describe.skipIf(!databaseUrl)("Property room and floor facts schema", () => {
  let db, creator, type;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo room facts creator",
        role: { create: { key: randomUUID() } },
      },
    });
    type = await db.propertyType.create({
      data: {
        key: "fixture-" + randomUUID(),
        group: "RESIDENTIAL",
        nameTh: "Demo ข้อมูลห้อง",
        nameEn: "Demo room facts",
        createdById: creator.id,
      },
    });
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  const data = (extra = {}) => ({
    propertyCode: "TEST-ROOM-" + randomUUID(),
    internalName: "Demo room facts",
    propertyTypeId: type.id,
    createdById: creator.id,
    ...extra,
  });

  test("keeps omitted facts unknown for ORM and SQL intake without a default", async () => {
    expect(await db.property.create({ data: data() })).toMatchObject({
      bedrooms: null,
      bathrooms: null,
      floorLabel: null,
    });
    const id = randomUUID();
    await db.$executeRaw`INSERT INTO properties (id,property_code,internal_name,property_type_id,created_by_id,updated_at)
      VALUES (${id}::uuid,${"TEST-ROOM-" + randomUUID()},'Demo SQL rooms',${type.id}::uuid,${creator.id}::uuid,CURRENT_TIMESTAMP)`;
    expect(await db.property.findUniqueOrThrow({ where: { id } })).toMatchObject({
      bedrooms: null,
      bathrooms: null,
      floorLabel: null,
    });
    const columns =
      await db.$queryRaw`SELECT column_name,data_type,is_nullable,column_default,character_maximum_length
      FROM information_schema.columns WHERE table_schema='public' AND table_name='properties'
      AND column_name IN ('bedrooms','bathrooms','floor_label') ORDER BY column_name`;
    expect(columns).toEqual([
      {
        column_name: "bathrooms",
        data_type: "integer",
        is_nullable: "YES",
        column_default: null,
        character_maximum_length: null,
      },
      {
        column_name: "bedrooms",
        data_type: "integer",
        is_nullable: "YES",
        column_default: null,
        character_maximum_length: null,
      },
      {
        column_name: "floor_label",
        data_type: "character varying",
        is_nullable: "YES",
        column_default: null,
        character_maximum_length: 32,
      },
    ]);
  });

  test("distinguishes zero from unknown and stores labels without numeric interpretation", async () => {
    for (const floorLabel of ["12", "12A", "G", "M", "B1", "ชั้นลอย", "A".repeat(32)]) {
      const row = await db.property.create({
        data: data({ bedrooms: 0, bathrooms: 0, floorLabel }),
      });
      expect(row).toMatchObject({ bedrooms: 0, bathrooms: 0, floorLabel, version: 1 });
    }
    const maximum = await db.property.create({
      data: data({ bedrooms: 2147483647, bathrooms: 2147483647 }),
    });
    expect(maximum).toMatchObject({
      bedrooms: 2147483647,
      bathrooms: 2147483647,
      floorLabel: null,
    });
  });

  test("rejects negative counts, overlong or blank labels and preserves failed updates", async () => {
    const row = await db.property.create({
      data: data({ bedrooms: 2, bathrooms: 1, floorLabel: "12A", areaSqm: "123456789012.123456" }),
    });
    for (const [changes, error] of [
      [{ bedrooms: -1 }, /chk_properties_bedrooms_nonnegative/],
      [{ bathrooms: -1 }, /chk_properties_bathrooms_nonnegative/],
      [{ floorLabel: "" }, /chk_properties_floor_label_not_blank/],
      [{ floorLabel: " \t\n" }, /chk_properties_floor_label_not_blank/],
      [{ floorLabel: "A".repeat(33) }, /too long|column/i],
    ]) {
      await expect(db.property.update({ where: { id: row.id }, data: changes })).rejects.toThrow(
        error,
      );
      expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(row);
    }
    await expect(
      db.$executeRaw`UPDATE properties SET bedrooms='1.5'::integer WHERE id=${row.id}::uuid`,
    ).rejects.toThrow();
    await expect(
      db.$executeRaw`UPDATE properties SET bathrooms=2147483648 WHERE id=${row.id}::uuid`,
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(row);
  });

  test("allows clearing facts and keeps their versioned write atomic with Audit", async () => {
    const row = await db.property.create({
      data: data({ bedrooms: 0, bathrooms: 1, floorLabel: "G" }),
    });
    await expect(
      db.$transaction(async (tx) => {
        await tx.property.update({
          where: { id: row.id },
          data: { bedrooms: 2, version: { increment: 1 } },
        });
        await tx.auditEvent.create({
          data: {
            actorId: creator.id,
            action: "fixture.property.rooms",
            targetType: "Property",
            targetId: row.id,
            result: "SUCCEEDED",
            correlationId: "invalid",
          },
        });
      }),
    ).rejects.toThrow();
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toEqual(row);
    await db.$transaction(async (tx) => {
      await tx.property.update({
        where: { id: row.id },
        data: { bedrooms: null, bathrooms: null, floorLabel: null, version: { increment: 1 } },
      });
      await tx.auditEvent.create({
        data: {
          actorId: creator.id,
          action: "fixture.property.rooms",
          targetType: "Property",
          targetId: row.id,
          result: "SUCCEEDED",
          correlationId: randomUUID(),
        },
      });
    });
    expect(await db.property.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({
      bedrooms: null,
      bathrooms: null,
      floorLabel: null,
      version: 2,
      propertyCode: row.propertyCode,
      createdById: row.createdById,
      createdAt: row.createdAt,
    });
    expect(await db.auditEvent.count({ where: { targetId: row.id } })).toBe(1);
  });

  test("prevents configurable keys from shadowing Core facts even through direct persistence", async () => {
    for (const key of ["bedrooms", "bed-room", "bathrooms", "bath-room", "floor-label", "floor"]) {
      await expect(
        db.attributeDefinition.create({
          data: { key, createdById: creator.id, deprecatedAt: new Date() },
        }),
      ).rejects.toThrow(/chk_attribute_definitions_property_room_keys/);
    }
    await expect(
      db.attributeDefinition.create({ data: { key: "FLOORLABEL", createdById: creator.id } }),
    ).rejects.toThrow(/chk_attribute_definitions_key_canonical/);
    expect(
      await db.attributeDefinition.create({
        data: { key: "fixture-" + randomUUID(), createdById: creator.id },
      }),
    ).toBeDefined();
  });

  test("upgrades the previous schema without rewriting facts, references, versions, times or audits; collisions roll back", async () => {
    const url = new URL(databaseUrl);
    expect(url.pathname).toBe("/realestate_test");
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    const schema = "room_upgrade_" + randomUUID().replaceAll("-", "");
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
        building = randomUUID(),
        definition = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${role}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${user}','rooms-upgrade@example.test','Demo upgrade','${role}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','rooms-upgrade','RESIDENTIAL','Demo','Demo','${user}',CURRENT_TIMESTAMP);
        INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES('${project}','PJ-23456789','Demo','Demo','${user}',CURRENT_TIMESTAMP);
        INSERT INTO buildings(id,building_code,name_th,name_en,project_id,created_by_id,updated_at) VALUES('${building}','BL-23456789','Demo','Demo','${project}','${user}',CURRENT_TIMESTAMP);
        INSERT INTO properties(id,property_code,internal_name,property_type_id,direct_project_id,building_id,area_sqm,version,created_by_id,updated_at,archived_at) VALUES
        ('${randomUUID()}','TEST-ROOM-ALONE','Demo','${typeId}',NULL,NULL,123456789012.123456,4,'${user}','2020-01-01',NULL),
        ('${randomUUID()}','TEST-ROOM-PROJECT','Demo','${typeId}','${project}',NULL,NULL,1,'${user}','2020-01-01',NULL),
        ('${randomUUID()}','TEST-ROOM-BUILDING','Demo','${typeId}',NULL,'${building}',1.234567,7,'${user}','2020-01-01','2021-01-01');
        INSERT INTO attribute_definitions(id,key,created_by_id,updated_at,deprecated_at) VALUES('${definition}','floor-label','${user}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${randomUUID()}','${user}','fixture.before.rooms','Project','${project}','SUCCEEDED','${randomUUID()}',CURRENT_TIMESTAMP);`,
      );
      const snapshot = async (omitFacts = false) => ({
        properties: await db.$queryRawUnsafe(
          `SELECT id,(to_jsonb(p)${omitFacts ? "-'bedrooms'-'bathrooms'-'floor_label'" : ""})::text AS row FROM "${schema}".properties p ORDER BY id`,
        ),
        parents: await db.$queryRawUnsafe(
          `SELECT (SELECT jsonb_agg(to_jsonb(p))::text FROM "${schema}".projects p) AS projects,(SELECT jsonb_agg(to_jsonb(b))::text FROM "${schema}".buildings b) AS buildings,(SELECT jsonb_agg(to_jsonb(a))::text FROM "${schema}".audit_events a) AS audits`,
        ),
      });
      const before = await snapshot();
      expect(() => execute(["-f", join(migrations, migrationName, "migration.sql")])).toThrow(
        /chk_attribute_definitions_property_room_keys/,
      );
      expect(await snapshot()).toEqual(before);
      const [columnCount] =
        await db.$queryRaw`SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema=${schema} AND table_name='properties' AND column_name IN ('bedrooms','bathrooms','floor_label')`;
      expect(columnCount.count).toBe(0);
      execute(
        [],
        `UPDATE attribute_definitions SET key='fixture-room-history' WHERE id='${definition}';`,
      );
      const definitionsBefore = await db.$queryRawUnsafe(
        `SELECT to_jsonb(d)::text AS row FROM "${schema}".attribute_definitions d`,
      );
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(await snapshot(true)).toEqual(before);
      expect(
        await db.$queryRawUnsafe(
          `SELECT to_jsonb(d)::text AS row FROM "${schema}".attribute_definitions d`,
        ),
      ).toEqual(definitionsBefore);
      const facts = await db.$queryRawUnsafe(
        `SELECT bedrooms,bathrooms,floor_label FROM "${schema}".properties`,
      );
      expect(facts).toHaveLength(3);
      expect(
        facts.every(
          (row) => row.bedrooms === null && row.bathrooms === null && row.floor_label === null,
        ),
      ).toBe(true);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
