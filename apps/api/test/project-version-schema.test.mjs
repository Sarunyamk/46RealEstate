import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261216010000_project_edit_version";
const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const code = () =>
  "PJ-" +
  Array.from(randomUUID().replaceAll("-", "").slice(0, 8), (c) => alphabet[parseInt(c, 16)]).join(
    "",
  );

describe.skipIf(!databaseUrl)("Project concurrency schema foundation", () => {
  let db, creator;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo Project version creator",
        role: { create: { key: randomUUID() } },
      },
    });
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  const data = (extra = {}) => ({
    projectCode: code(),
    nameTh: "Demo โครงการ",
    nameEn: "Demo Project",
    createdById: creator.id,
    ...extra,
  });

  test("defaults ORM/SQL intake to required positive Int32 and rejects invalid updates/overflow atomically", async () => {
    expect((await db.project.create({ data: data() })).version).toBe(1);
    const id = randomUUID();
    await db.$executeRaw`INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES(${id}::uuid,${code()},'Demo TH','Demo EN',${creator.id}::uuid,CURRENT_TIMESTAMP)`;
    expect((await db.project.findUniqueOrThrow({ where: { id } })).version).toBe(1);
    for (const version of [0, -1])
      await expect(db.project.create({ data: data({ version }) })).rejects.toThrow(
        /chk_projects_version_positive/,
      );
    await expect(
      db.$executeRaw`UPDATE projects SET version=NULL WHERE id=${id}::uuid`,
    ).rejects.toThrow(/version/);
    const [column] =
      await db.$queryRaw`SELECT data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' AND table_name='projects' AND column_name='version'`;
    expect(column).toEqual({ data_type: "integer", is_nullable: "NO", column_default: "1" });
    const before = await db.project.create({ data: data({ version: 2147483647 }) });
    for (const version of [0, -1, { increment: 1 }]) {
      await expect(
        db.project.update({ where: { id: before.id }, data: { nameTh: "Demo rejected", version } }),
      ).rejects.toThrow();
      expect(await db.project.findUniqueOrThrow({ where: { id: before.id } })).toEqual(before);
    }
  });

  test("one conditional concurrent writer wins; stale writes leave names, attribution and timestamps unchanged", async () => {
    const before = await db.project.create({ data: data() });
    const attempts = await Promise.all(
      ["A", "B"].map((writer) =>
        db.project.updateMany({
          where: { id: before.id, version: 1 },
          data: { nameTh: "Demo writer " + writer, version: { increment: 1 } },
        }),
      ),
    );
    expect(attempts.map((result) => result.count).sort()).toEqual([0, 1]);
    const winner = await db.project.findUniqueOrThrow({ where: { id: before.id } });
    expect(winner).toMatchObject({
      version: 2,
      nameTh: "Demo writer " + (attempts[0].count ? "A" : "B"),
      nameEn: before.nameEn,
      projectCode: before.projectCode,
      createdById: before.createdById,
      createdAt: before.createdAt,
      archivedAt: null,
    });
    expect(
      (
        await db.project.updateMany({
          where: { id: before.id, version: 1 },
          data: { nameEn: "Demo stale", version: { increment: 1 } },
        })
      ).count,
    ).toBe(0);
    expect(await db.project.findUniqueOrThrow({ where: { id: before.id } })).toEqual(winner);
  });

  test("counter/name writes and Audit commit or roll back together; schema does not auto-increment", async () => {
    const before = await db.project.create({ data: data() });
    const edit = (correlationId) =>
      db.$transaction(async (tx) => {
        expect(
          (
            await tx.project.updateMany({
              where: { id: before.id, version: 1 },
              data: { nameTh: "Demo atomic edit", version: { increment: 1 } },
            })
          ).count,
        ).toBe(1);
        await tx.auditEvent.create({
          data: {
            actorId: creator.id,
            action: "fixture.project.version",
            targetType: "Project",
            targetId: before.id,
            result: "SUCCEEDED",
            correlationId,
          },
        });
      });
    await expect(edit("invalid-uuid")).rejects.toThrow();
    expect(await db.project.findUniqueOrThrow({ where: { id: before.id } })).toEqual(before);
    expect(await db.auditEvent.count({ where: { targetId: before.id } })).toBe(0);
    await edit(randomUUID());
    expect((await db.project.findUniqueOrThrow({ where: { id: before.id } })).version).toBe(2);
    expect(await db.auditEvent.count({ where: { targetId: before.id } })).toBe(1);
    const unchangedCounter = await db.project.update({
      where: { id: before.id },
      data: { nameEn: "Demo direct storage fixture" },
    });
    expect(unchangedCounter.version).toBe(2); // Future owned command, not a trigger, increments the counter.
  });

  test("populated prior schema upgrades active/archived Projects without changing existing rows or references", async () => {
    expect(process.env.PG_BIN).toBeTruthy();
    const url = new URL(databaseUrl);
    expect(url.pathname).toBe("/realestate_test");
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    const schema = "project_version_upgrade_" + randomUUID().replaceAll("-", "");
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
        type = randomUUID(),
        active = randomUUID(),
        archived = randomUUID(),
        building = randomUUID(),
        direct = randomUUID(),
        nested = randomUUID(),
        definition = randomUUID(),
        definitionVersion = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${role}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${user}','project-version-upgrade@example.test','Demo upgrade','${role}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${type}','demo-project-version-upgrade','RESIDENTIAL','Demo','Demo','${user}',CURRENT_TIMESTAMP);
        INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,created_at,updated_at,archived_at) VALUES
          ('${active}','PJ-23456789','Demo active','Demo active','${user}','2020-01-01','2020-02-01',NULL),
          ('${archived}','PJ-2345678A','Demo archived','Demo archived','${user}','2020-01-01','2021-01-01','2021-01-01');
        INSERT INTO buildings(id,building_code,name_th,name_en,project_id,created_by_id,updated_at) VALUES('${building}','BL-23456789','Demo building','Demo building','${archived}','${user}','2020-02-01');
        INSERT INTO properties(id,property_code,internal_name,property_type_id,direct_project_id,building_id,area_sqm,version,created_by_id,updated_at) VALUES
          ('${direct}','TEST-PROJECT-VERSION-DIRECT','Demo direct','${type}','${active}',NULL,123456789012.123456,3,'${user}','2020-02-01'),
          ('${nested}','TEST-PROJECT-VERSION-BUILDING','Demo nested','${type}',NULL,'${building}',1.234567,4,'${user}','2020-02-01');
        INSERT INTO attribute_definitions(id,key,created_by_id,updated_at) VALUES('${definition}','demo-project-version-value','${user}',CURRENT_TIMESTAMP);
        INSERT INTO attribute_definition_versions(id,definition_id,version,data_type,label_th,label_en,created_by_id) VALUES('${definitionVersion}','${definition}',1,'BOOLEAN','Demo heading','Demo heading','${user}');
        INSERT INTO attribute_type_assignments(version_id,property_type_id) VALUES('${definitionVersion}','${type}');
        INSERT INTO property_attribute_values(id,property_id,definition_id,definition_version_id,value,created_by_id,updated_at) VALUES('${randomUUID()}','${direct}','${definition}','${definitionVersion}','false'::jsonb,'${user}',CURRENT_TIMESTAMP);
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${randomUUID()}','${user}','fixture.project.before.version','Project','${active}','SUCCEEDED','${randomUUID()}',CURRENT_TIMESTAMP);`,
      );
      const tables = await db.$queryRawUnsafe(
        `SELECT tablename FROM pg_tables WHERE schemaname='${schema}' ORDER BY tablename`,
      );
      async function snapshot(omitVersion = false) {
        const result = {};
        for (const { tablename } of tables)
          result[tablename] = await db.$queryRawUnsafe(
            `SELECT ${omitVersion && tablename === "projects" ? "to_jsonb(t)-'version'" : "to_jsonb(t)"} AS row FROM "${schema}"."${tablename}" t ORDER BY to_jsonb(t)::text`,
          );
        return result;
      }
      const before = await snapshot();
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(await snapshot(true)).toEqual(before);
      expect(
        await db.$queryRawUnsafe(`SELECT version FROM "${schema}".projects ORDER BY id`),
      ).toEqual([{ version: 1 }, { version: 1 }]);
      execute(
        [],
        `INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES('${randomUUID()}','PJ-2345678B','Demo new','Demo new','${user}',CURRENT_TIMESTAMP)`,
      );
      expect(
        await db.$queryRawUnsafe(
          `SELECT version FROM "${schema}".projects WHERE project_code='PJ-2345678B'`,
        ),
      ).toEqual([{ version: 1 }]);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
