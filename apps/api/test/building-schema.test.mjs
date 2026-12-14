import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261214150000_building_context_root";
const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function fixtureCode(prefix = "BL-") {
  return (
    prefix +
    Array.from(randomUUID().replaceAll("-", "").slice(0, 8), (c) => alphabet[parseInt(c, 16)]).join(
      "",
    )
  );
}

describe.skipIf(!databaseUrl)("Building context root schema", () => {
  let db, creator, project;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo Building creator",
        role: { create: { key: randomUUID() } },
      },
    });
    project = await db.project.create({
      data: {
        projectCode: fixtureCode("PJ-"),
        nameTh: "โครงการอาคารทดสอบ",
        nameEn: "Demo Building Project",
        createdById: creator.id,
      },
    });
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  function data(overrides = {}) {
    return {
      buildingCode: fixtureCode(),
      nameTh: "อาคารทดสอบ",
      nameEn: "Demo Building",
      createdById: creator.id,
      ...overrides,
    };
  }

  test("stores standalone and project-linked Buildings with timezone timestamps without creating Properties", async () => {
    const standalone = await db.building.create({ data: data() });
    expect(standalone).toMatchObject({
      projectId: null,
      archivedAt: null,
      createdById: creator.id,
    });
    expect(standalone.createdAt).toBeInstanceOf(Date);
    expect(standalone.updatedAt).toBeInstanceOf(Date);
    const linked = await db.building.create({
      data: data({ projectId: project.id }),
      include: { project: true },
    });
    expect(linked.project.id).toBe(project.id);
    expect(await db.property.count({ where: { createdById: creator.id } })).toBe(0);
    const columns =
      await db.$queryRaw`SELECT column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='buildings'`;
    for (const column_name of ["created_at", "updated_at"])
      expect(columns).toContainEqual({
        column_name,
        data_type: "timestamp with time zone",
        is_nullable: "NO",
      });
    expect(columns).toContainEqual({
      column_name: "project_id",
      data_type: "uuid",
      is_nullable: "YES",
    });
  });

  test("requires nonblank bounded bilingual names and the approved BL code alphabet in PostgreSQL", async () => {
    for (const field of ["nameTh", "nameEn"]) {
      for (const value of ["", " \t\n"])
        await expect(db.building.create({ data: data({ [field]: value }) })).rejects.toThrow(
          /chk_buildings_name_/,
        );
      await expect(
        db.building.create({ data: data({ [field]: "x".repeat(161) }) }),
      ).rejects.toThrow();
    }
    for (const buildingCode of [
      "",
      "BL-2345678",
      "PJ-23456789",
      "BL-23456780",
      "BL-23456781",
      "BL-2345678I",
      "BL-2345678L",
      "BL-2345678O",
      "bl-23456789",
      "BL-2345678 ",
    ])
      await expect(db.building.create({ data: data({ buildingCode }) })).rejects.toThrow(
        /chk_buildings_code_format/,
      );
    await expect(
      db.$executeRaw`INSERT INTO buildings(id,building_code,name_th,created_by_id,updated_at) VALUES(${randomUUID()}::uuid,${fixtureCode()},'Demo',${creator.id}::uuid,CURRENT_TIMESTAMP)`,
    ).rejects.toThrow(/name_en/);
    await expect(
      db.$executeRaw`INSERT INTO buildings(id,building_code,name_en,created_by_id,updated_at) VALUES(${randomUUID()}::uuid,${fixtureCode()},'Demo',${creator.id}::uuid,CURRENT_TIMESTAMP)`,
    ).rejects.toThrow(/name_th/);
  });

  test("reserves codes under concurrency and archive while allowing duplicate names", async () => {
    const buildingCode = fixtureCode();
    const results = await Promise.allSettled(
      [1, 2].map(() => db.building.create({ data: data({ buildingCode }) })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected").reason.code).toBe("P2002");
    const row = results.find((r) => r.status === "fulfilled").value;
    const archivedAt = new Date();
    expect(await db.building.update({ where: { id: row.id }, data: { archivedAt } })).toMatchObject(
      { buildingCode, archivedAt, createdById: creator.id, createdAt: row.createdAt },
    );
    await expect(db.building.create({ data: data({ buildingCode }) })).rejects.toMatchObject({
      code: "P2002",
    });
    await expect(db.building.create({ data: data() })).resolves.toMatchObject({
      nameTh: row.nameTh,
      nameEn: row.nameEn,
    });
  });

  test("preserves identity, code and creator but permits name edits and updated timestamps", async () => {
    const start = new Date("2020-01-01T00:00:00Z");
    const row = await db.building.create({ data: data({ createdAt: start, updatedAt: start }) });
    const other = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo other Building creator",
        roleId: creator.roleId,
      },
    });
    for (const changes of [
      { id: randomUUID() },
      { buildingCode: fixtureCode() },
      { createdById: other.id },
      { createdAt: new Date("2010-01-01") },
    ])
      await expect(db.building.update({ where: { id: row.id }, data: changes })).rejects.toThrow(
        /immutable/,
      );
    const edited = await db.building.update({
      where: { id: row.id },
      data: {
        buildingCode: row.buildingCode,
        createdById: creator.id,
        createdAt: start,
        nameTh: "อาคารแก้ไข",
        nameEn: "Demo edited Building",
      },
    });
    expect(edited).toMatchObject({
      id: row.id,
      buildingCode: row.buildingCode,
      createdAt: start,
      nameTh: "อาคารแก้ไข",
      nameEn: "Demo edited Building",
    });
    expect(edited.updatedAt.getTime()).toBeGreaterThan(start.getTime());
  });

  test("rejects missing Project/creator and restricts deleting referenced parents", async () => {
    for (const change of [{ projectId: randomUUID() }, { createdById: randomUUID() }])
      await expect(db.building.create({ data: data(change) })).rejects.toMatchObject({
        code: "P2003",
      });
    await db.building.create({ data: data({ projectId: project.id }) });
    await expect(db.project.delete({ where: { id: project.id } })).rejects.toMatchObject({
      code: "P2003",
    });
    const isolatedCreator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo restricted Building creator",
        roleId: creator.roleId,
      },
    });
    const standalone = await db.building.create({
      data: data({ createdById: isolatedCreator.id }),
    });
    await expect(
      db.internalUser.delete({ where: { id: isolatedCreator.id } }),
    ).rejects.toMatchObject({
      code: "P2003",
    });
    expect(await db.building.findUnique({ where: { id: standalone.id } })).not.toBeNull();
  });

  test("archiving a Project preserves its existing Building association without cascading lifecycle", async () => {
    const ownProject = await db.project.create({
      data: {
        projectCode: fixtureCode("PJ-"),
        nameTh: "โครงการทดสอบเก็บประวัติ",
        nameEn: "Demo archive context",
        createdById: creator.id,
      },
    });
    const row = await db.building.create({ data: data({ projectId: ownProject.id }) });
    await db.project.update({ where: { id: ownProject.id }, data: { archivedAt: new Date() } });
    const retained = await db.building.findUniqueOrThrow({
      where: { id: row.id },
      include: { project: true },
    });
    expect(retained).toMatchObject({ ...row, projectId: ownProject.id, archivedAt: null });
    expect(retained.project.archivedAt).toBeInstanceOf(Date);
    // New-assignment eligibility is a later Nest workflow, not a conditional foreign key.
  });

  test("upgrades preceding migrations while preserving existing Project, Property and Audit rows", async () => {
    expect(process.env.PG_BIN).toBeTruthy();
    const url = new URL(databaseUrl);
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    expect(url.pathname).toBe("/realestate_test");
    const schema = "building_upgrade_" + randomUUID().replaceAll("-", "");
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
        propertyId = randomUUID(),
        projectId = randomUUID(),
        auditId = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${roleId}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${userId}','building-upgrade@example.test','Demo upgrade','${roleId}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','building-upgrade-demo','RESIDENTIAL','Demo','Demo','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO properties(id,property_code,internal_name,property_type_id,created_by_id,updated_at,area_sqm) VALUES('${propertyId}','PR-23456789','Demo retained','${typeId}','${userId}',CURRENT_TIMESTAMP,35.125);
        INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES('${projectId}','PJ-23456789','Demo TH','Demo EN','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${auditId}','${userId}','fixture.building.before','Project','${projectId}','SUCCEEDED','${auditId}',CURRENT_TIMESTAMP);`,
      );
      const snapshot = () =>
        db.$queryRawUnsafe(
          `SELECT (SELECT row_to_json(p)::text FROM "${schema}".properties p WHERE id='${propertyId}') AS property,(SELECT row_to_json(p)::text FROM "${schema}".projects p WHERE id='${projectId}') AS project,(SELECT row_to_json(a)::text FROM "${schema}".audit_events a WHERE id='${auditId}') AS audit`,
        );
      const before = await snapshot();
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(await snapshot()).toEqual(before);
      execute(
        [],
        `INSERT INTO buildings(id,building_code,name_th,name_en,project_id,created_by_id,updated_at) VALUES('${randomUUID()}','BL-23456789','Demo TH','Demo EN','${projectId}','${userId}',CURRENT_TIMESTAMP);`,
      );
      const [result] = await db.$queryRawUnsafe(
        `SELECT count(*)::int AS count FROM "${schema}".buildings WHERE project_id='${projectId}'`,
      );
      expect(result.count).toBe(1);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
