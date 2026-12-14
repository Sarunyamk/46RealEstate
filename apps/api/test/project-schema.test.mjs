import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261214070000_project_context_root";
const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
// Fixture codes only; the production generator belongs to the later Nest package.
function fixtureCode() {
  return (
    "PJ-" +
    Array.from(randomUUID().replaceAll("-", "").slice(0, 8), (c) => alphabet[parseInt(c, 16)]).join(
      "",
    )
  );
}

describe.skipIf(!databaseUrl)("Project context root schema", () => {
  let db, creator;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo Project schema creator",
        role: { create: { key: randomUUID() } },
      },
    });
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  function data(overrides = {}) {
    return {
      projectCode: fixtureCode(),
      nameTh: "โครงการทดสอบ",
      nameEn: "Demo Project",
      createdById: creator.id,
      ...overrides,
    };
  }

  test("requires both names and stores attribution and timezone timestamps without creating a Property", async () => {
    const count = await db.property.count({ where: { createdById: creator.id } });
    const row = await db.project.create({ data: data() });
    expect(row).toMatchObject({
      nameTh: "โครงการทดสอบ",
      nameEn: "Demo Project",
      createdById: creator.id,
      archivedAt: null,
    });
    expect(row.createdAt).toBeInstanceOf(Date);
    expect(row.updatedAt).toBeInstanceOf(Date);
    expect(await db.property.count({ where: { createdById: creator.id } })).toBe(count);
    const columns =
      await db.$queryRaw`SELECT column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='projects'`;
    for (const column_name of ["created_at", "updated_at"])
      expect(columns).toContainEqual({
        column_name,
        data_type: "timestamp with time zone",
        is_nullable: "NO",
      });
    await expect(
      db.$executeRaw`INSERT INTO projects(id,project_code,name_th,created_by_id,updated_at) VALUES(${randomUUID()}::uuid,${fixtureCode()},'Demo',${creator.id}::uuid,CURRENT_TIMESTAMP)`,
    ).rejects.toThrow(/name_en/);
    await expect(
      db.$executeRaw`INSERT INTO projects(id,project_code,name_en,created_by_id,updated_at) VALUES(${randomUUID()}::uuid,${fixtureCode()},'Demo',${creator.id}::uuid,CURRENT_TIMESTAMP)`,
    ).rejects.toThrow(/name_th/);
  });

  test("rejects blank bilingual names and codes outside the agreed alphabet in PostgreSQL", async () => {
    for (const field of ["nameTh", "nameEn"])
      for (const value of ["", " \t\n"])
        await expect(db.project.create({ data: data({ [field]: value }) })).rejects.toThrow(
          /chk_projects_name_/,
        );
    for (const projectCode of [
      "",
      "PJ-2345678",
      "PR-23456789",
      "PJ-23456780",
      "PJ-2345678I",
      "PJ-2345678L",
      "PJ-2345678O",
      "PJ-23456781",
      "pj-23456789",
      "PJ-2345678 ",
    ])
      await expect(db.project.create({ data: data({ projectCode }) })).rejects.toThrow(
        /chk_projects_code_format/,
      );
    for (const field of ["nameTh", "nameEn"])
      await expect(
        db.project.create({ data: data({ [field]: "x".repeat(161) }) }),
      ).rejects.toThrow();
  });

  test("reserves codes concurrently and after archive while allowing duplicate display names", async () => {
    const projectCode = fixtureCode();
    const results = await Promise.allSettled(
      [1, 2].map(() => db.project.create({ data: data({ projectCode }) })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected").reason.code).toBe("P2002");
    const row = results.find((r) => r.status === "fulfilled").value;
    const archivedAt = new Date();
    expect(await db.project.update({ where: { id: row.id }, data: { archivedAt } })).toMatchObject({
      projectCode,
      archivedAt,
      createdById: creator.id,
      createdAt: row.createdAt,
    });
    await expect(db.project.create({ data: data({ projectCode }) })).rejects.toMatchObject({
      code: "P2002",
    });
    await expect(db.project.create({ data: data() })).resolves.toMatchObject({
      nameTh: row.nameTh,
      nameEn: row.nameEn,
    });
  });

  test("preserves immutable identity and attribution but allows name edits with updatedAt", async () => {
    const start = new Date("2020-01-01T00:00:00Z");
    const row = await db.project.create({ data: data({ createdAt: start, updatedAt: start }) });
    const other = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo other creator",
        roleId: creator.roleId,
      },
    });
    for (const changes of [
      { id: randomUUID() },
      { projectCode: fixtureCode() },
      { createdById: other.id },
      { createdAt: new Date("2010-01-01") },
    ])
      await expect(db.project.update({ where: { id: row.id }, data: changes })).rejects.toThrow(
        /immutable/,
      );
    const edited = await db.project.update({
      where: { id: row.id },
      data: {
        projectCode: row.projectCode,
        createdById: creator.id,
        createdAt: start,
        nameTh: "โครงการแก้ไข",
        nameEn: "Demo edited",
      },
    });
    expect(edited).toMatchObject({
      id: row.id,
      projectCode: row.projectCode,
      createdById: creator.id,
      createdAt: start,
      nameTh: "โครงการแก้ไข",
      nameEn: "Demo edited",
    });
    expect(edited.updatedAt.getTime()).toBeGreaterThan(start.getTime());
  });

  test("rejects a missing creator and restricts deleting or changing the referenced creator ID", async () => {
    await expect(
      db.project.create({ data: data({ createdById: randomUUID() }) }),
    ).rejects.toMatchObject({ code: "P2003" });
    await db.project.create({ data: data() });
    await expect(db.internalUser.delete({ where: { id: creator.id } })).rejects.toMatchObject({
      code: "P2003",
    });
    await expect(
      db.internalUser.update({ where: { id: creator.id }, data: { id: randomUUID() } }),
    ).rejects.toMatchObject({ code: "P2003" });
  });

  test("upgrades the preceding schema without modifying an existing Property or audit", async () => {
    expect(process.env.PG_BIN).toBeTruthy();
    const url = new URL(databaseUrl);
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    expect(url.pathname).toBe("/realestate_test");
    const schema = "project_upgrade_" + randomUUID().replaceAll("-", "");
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
        auditId = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${roleId}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${userId}','project-upgrade@example.test','Demo upgrade','${roleId}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','project-upgrade-demo','RESIDENTIAL','Demo','Demo','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO properties(id,property_code,internal_name,property_type_id,created_by_id,updated_at,area_sqm) VALUES('${propertyId}','PR-23456789','Demo retained','${typeId}','${userId}',CURRENT_TIMESTAMP,35.125);
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${auditId}','${userId}','fixture.project.before','Property','${propertyId}','SUCCEEDED','${auditId}',CURRENT_TIMESTAMP);`,
      );
      const before = await db.$queryRawUnsafe(
        `SELECT row_to_json(p)::text AS record FROM "${schema}".properties p WHERE id='${propertyId}'`,
      );
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(
        await db.$queryRawUnsafe(
          `SELECT row_to_json(p)::text AS record FROM "${schema}".properties p WHERE id='${propertyId}'`,
        ),
      ).toEqual(before);
      const [counts] = await db.$queryRawUnsafe(
        `SELECT (SELECT count(*) FROM "${schema}".internal_users)::int AS users,(SELECT count(*) FROM "${schema}".property_types)::int AS types,(SELECT count(*) FROM "${schema}".audit_events)::int AS audits,(SELECT count(*) FROM "${schema}".projects)::int AS projects`,
      );
      expect(counts).toEqual({ users: 1, types: 1, audits: 1, projects: 0 });
      execute(
        [],
        `INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES('${randomUUID()}','PJ-23456789','Demo TH','Demo EN','${userId}',CURRENT_TIMESTAMP);`,
      );
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
