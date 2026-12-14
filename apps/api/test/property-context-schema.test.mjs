import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const migrationName = "20261214170000_property_context_associations";
const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const contextCode = (prefix) =>
  prefix +
  Array.from(randomUUID().replaceAll("-", "").slice(0, 8), (c) => alphabet[parseInt(c, 16)]).join(
    "",
  );
describe.skipIf(!databaseUrl)("Property context association schema", () => {
  let db, creator, type, projectA, projectB;
  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo Property context creator",
        role: { create: { key: randomUUID() } },
      },
    });
    type = await db.propertyType.create({
      data: {
        key: "fixture-" + randomUUID(),
        group: "RESIDENTIAL",
        nameTh: "ประเภทบริบททดสอบ",
        nameEn: "Demo context type",
        createdById: creator.id,
      },
    });
    projectA = await project();
    projectB = await project();
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  function project() {
    return db.project.create({
      data: {
        projectCode: contextCode("PJ-"),
        nameTh: "โครงการบริบททดสอบ",
        nameEn: "Demo context Project",
        createdById: creator.id,
      },
    });
  }
  function building(projectId = null) {
    return db.building.create({
      data: {
        buildingCode: contextCode("BL-"),
        nameTh: "อาคารบริบททดสอบ",
        nameEn: "Demo context Building",
        projectId,
        createdById: creator.id,
      },
    });
  }
  function data(extra = {}) {
    return {
      propertyCode: "TEST-CTX-" + randomUUID(),
      internalName: "Demo Property context",
      propertyTypeId: type.id,
      createdById: creator.id,
      ...extra,
    };
  }
  async function context(id) {
    const row = await db.property.findUniqueOrThrow({
      where: { id },
      include: { directProject: true, building: { include: { project: true } } },
    });
    return { row, projectId: row.building ? row.building.projectId : row.directProjectId };
  }

  test("stores standalone, direct Project and Building-derived context without duplicate Project membership", async () => {
    const standalone = await db.property.create({ data: data() });
    expect(standalone).toMatchObject({ directProjectId: null, buildingId: null });
    const direct = await db.property.create({ data: data({ directProjectId: projectA.id }) });
    expect((await context(direct.id)).projectId).toBe(projectA.id);
    const inProject = await building(projectB.id);
    const linked = await db.property.create({ data: data({ buildingId: inProject.id }) });
    expect(linked.directProjectId).toBeNull();
    expect((await context(linked.id)).projectId).toBe(projectB.id);
    const outsideProject = await building();
    const outside = await db.property.create({ data: data({ buildingId: outsideProject.id }) });
    expect((await context(outside.id)).projectId).toBeNull();
    const columns =
      await db.$queryRaw`SELECT column_name,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='properties'`;
    for (const column_name of ["direct_project_id", "building_id"])
      expect(columns).toContainEqual({ column_name, is_nullable: "YES" });
  });

  test("rejects duplicate context even if both references identify the same Project, and restricts parent deletion", async () => {
    const parent = await project(),
      block = await building(parent.id);
    for (const directProjectId of [parent.id, projectA.id])
      await expect(
        db.property.create({ data: data({ directProjectId, buildingId: block.id }) }),
      ).rejects.toThrow(/chk_properties_exclusive_context/);
    for (const change of [{ directProjectId: randomUUID() }, { buildingId: randomUUID() }])
      await expect(db.property.create({ data: data(change) })).rejects.toMatchObject({
        code: "P2003",
      });
    await db.property.create({ data: data({ buildingId: block.id }) });
    await expect(db.building.delete({ where: { id: block.id } })).rejects.toMatchObject({
      code: "P2003",
    });
    const directParent = await project();
    await db.property.create({ data: data({ directProjectId: directParent.id }) });
    await expect(db.project.delete({ where: { id: directParent.id } })).rejects.toMatchObject({
      code: "P2003",
    });
  });

  test("permits explicit context replacement and clearing without changing immutable attribution or parent metadata", async () => {
    const block = await building(projectA.id);
    const originalParent = await db.building.findUniqueOrThrow({ where: { id: block.id } });
    const start = new Date("2020-01-01T00:00:00Z");
    const row = await db.property.create({
      data: data({ createdAt: start, updatedAt: start, directProjectId: projectB.id }),
    });
    const changed = await db.property.update({
      where: { id: row.id },
      data: { directProjectId: null, buildingId: block.id },
    });
    expect(changed).toMatchObject({
      propertyCode: row.propertyCode,
      createdById: creator.id,
      createdAt: start,
      directProjectId: null,
      buildingId: block.id,
    });
    expect(changed.updatedAt.getTime()).toBeGreaterThan(start.getTime());
    expect(await db.building.findUniqueOrThrow({ where: { id: block.id } })).toEqual(
      originalParent,
    );
    const cleared = await db.property.update({ where: { id: row.id }, data: { buildingId: null } });
    expect(cleared).toMatchObject({ directProjectId: null, buildingId: null });
    await expect(
      db.building.update({ where: { id: block.id }, data: { projectId: projectB.id } }),
    ).resolves.toMatchObject({ projectId: projectB.id });
  });

  test("blocks Building reparenting, clearing and adding a Project while any active or archived Property refers to it", async () => {
    for (const archivedAt of [null, new Date()]) {
      const block = await building(projectA.id);
      await db.property.create({ data: data({ buildingId: block.id, archivedAt }) });
      for (const projectId of [projectB.id, null])
        await expect(
          db.building.update({ where: { id: block.id }, data: { projectId } }),
        ).rejects.toThrow(/Referenced Building Project cannot change/);
      await expect(
        db.building.update({
          where: { id: block.id },
          data: { projectId: projectA.id, nameTh: "อาคารแก้ไขชื่อ", archivedAt: new Date() },
        }),
      ).resolves.toMatchObject({ projectId: projectA.id, nameTh: "อาคารแก้ไขชื่อ" });
      const standalone = await building();
      await db.property.create({ data: data({ buildingId: standalone.id, archivedAt }) });
      await expect(
        db.building.update({ where: { id: standalone.id }, data: { projectId: projectA.id } }),
      ).rejects.toThrow(/Referenced Building Project cannot change/);
    }
  });

  test("parent archive preserves current references and never archives the Property implicitly", async () => {
    const parent = await project(),
      block = await building(parent.id);
    const linked = await db.property.create({ data: data({ buildingId: block.id }) });
    const direct = await db.property.create({ data: data({ directProjectId: parent.id }) });
    await db.project.update({ where: { id: parent.id }, data: { archivedAt: new Date() } });
    await db.building.update({ where: { id: block.id }, data: { archivedAt: new Date() } });
    for (const id of [linked.id, direct.id]) {
      const resolved = await context(id);
      expect(resolved.projectId).toBe(parent.id);
      expect(resolved.row.archivedAt).toBeNull();
    }
  });

  test("a Property link commits before a concurrent ReadCommitted move, which then rejects the referenced Building", async () => {
    const block = await building(projectA.id);
    let signal, release;
    const ready = new Promise((resolve) => (signal = resolve)),
      gate = new Promise((resolve) => (release = resolve));
    const linking = db.$transaction(async (tx) => {
      const row = await tx.property.create({ data: data({ buildingId: block.id }) });
      signal();
      await gate;
      return row;
    });
    let moving;
    try {
      await ready;
      let settled = false;
      moving = db.building
        .update({ where: { id: block.id }, data: { projectId: projectB.id } })
        .then(
          (value) => ({ value }),
          (error) => ({ error }),
        )
        .finally(() => {
          settled = true;
        });
      await setTimeout(100);
      expect(settled).toBe(false);
      release();
      const row = await linking;
      const outcome = await moving;
      expect(outcome.error?.message).toMatch(/Referenced Building Project cannot change/);
      expect((await context(row.id)).projectId).toBe(projectA.id);
    } finally {
      release();
      await linking;
      await moving;
    }
  });

  test("a committed Building move is observed by a waiting new Property link", async () => {
    const block = await building(projectA.id);
    let signal, release;
    const ready = new Promise((resolve) => (signal = resolve)),
      gate = new Promise((resolve) => (release = resolve));
    const moving = db.$transaction(async (tx) => {
      await tx.building.update({ where: { id: block.id }, data: { projectId: projectB.id } });
      signal();
      await gate;
    });
    let linking;
    try {
      await ready;
      let settled = false;
      linking = db.property.create({ data: data({ buildingId: block.id }) }).finally(() => {
        settled = true;
      });
      await setTimeout(100);
      expect(settled).toBe(false);
      release();
      await moving;
      expect((await context((await linking).id)).projectId).toBe(projectB.id);
    } finally {
      release();
      await moving;
      await linking;
    }
  });

  test("invalidates a stale RepeatableRead move when another transaction links a Property", async () => {
    const block = await building(projectA.id);
    let signal, release;
    const ready = new Promise((resolve) => (signal = resolve)),
      gate = new Promise((resolve) => (release = resolve));
    const moving = db
      .$transaction(
        async (tx) => {
          await tx.building.findUniqueOrThrow({ where: { id: block.id } });
          signal();
          await gate;
          return tx.building.update({ where: { id: block.id }, data: { projectId: projectB.id } });
        },
        { isolationLevel: "RepeatableRead" },
      )
      .then(
        (value) => ({ value }),
        (error) => ({ error }),
      );
    try {
      await ready;
      const row = await db.property.create({ data: data({ buildingId: block.id }) });
      release();
      const result = await moving;
      expect(result.error?.code).toBe("P2034");
      expect((await context(row.id)).projectId).toBe(projectA.id);
    } finally {
      release();
      await moving;
    }
  });

  test("invalidates a stale RepeatableRead link after a concurrent Building move", async () => {
    const block = await building(projectA.id),
      input = data({ buildingId: block.id });
    let signal, release;
    const ready = new Promise((resolve) => (signal = resolve)),
      gate = new Promise((resolve) => (release = resolve));
    const linking = db
      .$transaction(
        async (tx) => {
          await tx.building.findUniqueOrThrow({ where: { id: block.id } });
          signal();
          await gate;
          return tx.property.create({ data: input });
        },
        { isolationLevel: "RepeatableRead" },
      )
      .then(
        (value) => ({ value }),
        (error) => ({ error }),
      );
    try {
      await ready;
      await db.building.update({ where: { id: block.id }, data: { projectId: projectB.id } });
      release();
      const result = await linking;
      expect(result.error?.code).toBe("P2034");
      expect(
        await db.property.findUnique({ where: { propertyCode: input.propertyCode } }),
      ).toBeNull();
    } finally {
      release();
      await linking;
    }
  });

  test("rolls back a same-transaction link and move when membership would change", async () => {
    const block = await building(projectA.id),
      input = data({ buildingId: block.id });
    await expect(
      db.$transaction(async (tx) => {
        await tx.property.create({ data: input });
        await tx.building.update({ where: { id: block.id }, data: { projectId: projectB.id } });
      }),
    ).rejects.toThrow(/Referenced Building Project cannot change/);
    expect(
      await db.property.findUnique({ where: { propertyCode: input.propertyCode } }),
    ).toBeNull();
    expect((await db.building.findUniqueOrThrow({ where: { id: block.id } })).projectId).toBe(
      projectA.id,
    );
  });

  test("upgrades existing rows to null contexts and keeps schema-local guards effective", async () => {
    expect(process.env.PG_BIN).toBeTruthy();
    const url = new URL(databaseUrl);
    expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
    expect(url.pathname).toBe("/realestate_test");
    const schema = "property_context_upgrade_" + randomUUID().replaceAll("-", "");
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
        projectId = randomUUID(),
        buildingId = randomUUID(),
        propertyId = randomUUID(),
        auditId = randomUUID();
      execute(
        [],
        `INSERT INTO roles(id,key,updated_at) VALUES('${roleId}','manager',CURRENT_TIMESTAMP);
        INSERT INTO internal_users(id,email,display_name,role_id,updated_at) VALUES('${userId}','property-context-upgrade@example.test','Demo upgrade','${roleId}',CURRENT_TIMESTAMP);
        INSERT INTO property_types(id,key,group_key,name_th,name_en,created_by_id,updated_at) VALUES('${typeId}','context-upgrade-demo','RESIDENTIAL','Demo','Demo','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO projects(id,project_code,name_th,name_en,created_by_id,updated_at) VALUES('${projectId}','PJ-23456789','Demo TH','Demo EN','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO buildings(id,building_code,name_th,name_en,project_id,created_by_id,updated_at) VALUES('${buildingId}','BL-23456789','Demo TH','Demo EN','${projectId}','${userId}',CURRENT_TIMESTAMP);
        INSERT INTO properties(id,property_code,internal_name,property_type_id,created_by_id,updated_at,area_sqm) VALUES('${propertyId}','PR-23456789','Demo retained','${typeId}','${userId}',CURRENT_TIMESTAMP,35.125);
        INSERT INTO audit_events(id,actor_id,action,target_type,target_id,result,correlation_id,occurred_at) VALUES('${auditId}','${userId}','fixture.context.before','Property','${propertyId}','SUCCEEDED','${auditId}',CURRENT_TIMESTAMP);`,
      );
      const snapshot = () =>
        db.$queryRawUnsafe(
          `SELECT (SELECT to_jsonb(p)-'direct_project_id'-'building_id' FROM "${schema}".properties p WHERE id='${propertyId}') AS property,(SELECT to_jsonb(b) FROM "${schema}".buildings b WHERE id='${buildingId}') AS building,(SELECT to_jsonb(p) FROM "${schema}".projects p WHERE id='${projectId}') AS project,(SELECT to_jsonb(a) FROM "${schema}".audit_events a WHERE id='${auditId}') AS audit`,
        );
      const before = await snapshot();
      execute(["-f", join(migrations, migrationName, "migration.sql")]);
      expect(await snapshot()).toEqual(before);
      const [legacy] = await db.$queryRawUnsafe(
        `SELECT direct_project_id,building_id FROM "${schema}".properties WHERE id='${propertyId}'`,
      );
      expect(legacy).toEqual({ direct_project_id: null, building_id: null });
      await db.$executeRawUnsafe(
        `UPDATE "${schema}".properties SET building_id='${buildingId}' WHERE id='${propertyId}'`,
      );
      await expect(
        db.$executeRawUnsafe(
          `UPDATE "${schema}".buildings SET project_id=NULL WHERE id='${buildingId}'`,
        ),
      ).rejects.toThrow(/Referenced Building Project cannot change/);
      expect((await snapshot())[0].building).toEqual(before[0].building);
    } finally {
      await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    }
  }, 30000);
});
