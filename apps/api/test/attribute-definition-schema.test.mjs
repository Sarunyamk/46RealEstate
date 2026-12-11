import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, test, expect } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)("Attribute Definition schema", () => {
  let db, creator, propertyType;

  beforeAll(async () => {
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await db.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Attribute creator fixture",
        role: { create: { key: randomUUID() } },
      },
    });
    propertyType = await db.propertyType.create({
      data: {
        key: `fixture-${randomUUID()}`,
        group: "RESIDENTIAL",
        nameTh: "ประเภททดสอบ",
        nameEn: "Attribute fixture type",
        createdById: creator.id,
      },
    });
  });

  afterAll(async () => {
    await db?.$disconnect();
  });

  function definitionData(overrides = {}) {
    return { key: `fixture-${randomUUID()}`, createdById: creator.id, ...overrides };
  }
  function versionData(definitionId, overrides = {}) {
    return {
      definitionId,
      version: 1,
      dataType: "TEXT",
      labelTh: "หัวข้อทดสอบ",
      labelEn: "Fixture label",
      createdById: creator.id,
      ...overrides,
    };
  }
  function optionData(versionId, overrides = {}) {
    return { versionId, key: "garden", labelTh: "สวน", labelEn: "Garden", ...overrides };
  }

  test("supports all approved data types, bilingual metadata and safe defaults with timestamps", async () => {
    for (const dataType of ["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"]) {
      const definition = await db.attributeDefinition.create({ data: definitionData() });
      const version = await db.attributeDefinitionVersion.create({
        data: versionData(definition.id, {
          dataType,
          multiline: dataType === "TEXT",
          helpTh: "คำแนะนำ",
          helpEn: "Help",
          ...(dataType === "NUMBER" && { unitTh: "ตัว", unitEn: "units", validation: { min: 0 } }),
        }),
      });
      expect(definition).toMatchObject({
        deprecatedAt: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      expect(version).toMatchObject({
        dataType,
        labelTh: "หัวข้อทดสอบ",
        labelEn: "Fixture label",
        createdById: creator.id,
        createdAt: expect.any(Date),
        isRequired: false,
        isPublic: false,
        isFilterable: false,
        isSearchable: false,
        isComparable: false,
      });
    }
  });

  test("keeps previous labels, options and type applicability when a new snapshot is added", async () => {
    const definition = await db.attributeDefinition.create({ data: definitionData() });
    const first = await db.attributeDefinitionVersion.create({
      data: versionData(definition.id, { dataType: "MULTI_SELECT" }),
    });
    await db.attributeOption.create({ data: optionData(first.id) });
    const assignment = await db.attributeTypeAssignment.create({
      data: { versionId: first.id, propertyTypeId: propertyType.id },
    });
    expect(assignment.createdAt).toBeInstanceOf(Date);
    const oldSnapshot = await db.attributeDefinitionVersion.findUniqueOrThrow({
      where: { id: first.id },
      include: { options: true, propertyTypes: true },
    });
    const second = await db.attributeDefinitionVersion.create({
      data: versionData(definition.id, {
        version: 2,
        dataType: "MULTI_SELECT",
        labelTh: "สิ่งอำนวยความสะดวก",
        labelEn: "Amenities",
      }),
    });
    const newerOption = await db.attributeOption.create({
      data: optionData(second.id, { labelTh: "สวนส่วนกลาง", labelEn: "Shared garden" }),
    });
    expect(newerOption.createdAt).toBeInstanceOf(Date);
    expect(
      await db.attributeDefinitionVersion.findUniqueOrThrow({
        where: { id: first.id },
        include: { options: true, propertyTypes: true },
      }),
    ).toEqual(oldSnapshot);
    expect(
      await db.attributeDefinitionVersion.count({ where: { definitionId: definition.id } }),
    ).toBe(2);
    const initial = new Date("2020-01-01T00:00:00Z");
    await db.attributeDefinition.update({
      where: { id: definition.id },
      data: { updatedAt: initial },
    });
    const deprecated = await db.attributeDefinition.update({
      where: { id: definition.id },
      data: { deprecatedAt: new Date() },
    });
    expect(deprecated.updatedAt.getTime()).toBeGreaterThan(initial.getTime());
    await expect(
      db.attributeDefinition.create({ data: definitionData({ key: definition.key }) }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  test("rejects duplicate version numbers, option keys and applicability rows", async () => {
    const definition = await db.attributeDefinition.create({ data: definitionData() });
    const data = versionData(definition.id, { dataType: "SINGLE_SELECT" });
    const version = await db.attributeDefinitionVersion.create({ data });
    await expect(db.attributeDefinitionVersion.create({ data })).rejects.toMatchObject({
      code: "P2002",
    });
    await db.attributeOption.create({ data: optionData(version.id) });
    await expect(db.attributeOption.create({ data: optionData(version.id) })).rejects.toMatchObject(
      { code: "P2002" },
    );
    const assignment = { versionId: version.id, propertyTypeId: propertyType.id };
    await db.attributeTypeAssignment.create({ data: assignment });
    await expect(db.attributeTypeAssignment.create({ data: assignment })).rejects.toMatchObject({
      code: "P2002",
    });
  });

  test("rejects invalid keys, blank labels, invalid presentation and unbounded configuration in PostgreSQL", async () => {
    await expect(
      db.attributeDefinition.create({ data: definitionData({ key: "Bad_Key" }) }),
    ).rejects.toThrow();
    const definition = await db.attributeDefinition.create({ data: definitionData() });
    for (const overrides of [
      { version: 0 },
      { labelTh: " \t\n" },
      { labelEn: " " },
      { sortOrder: -1 },
      { dataType: "NUMBER", multiline: true },
      { unitTh: "ตัว" },
      { unitTh: " ", unitEn: "units" },
      { validation: [] },
      { validation: { text: "x".repeat(4096) } },
    ]) {
      await expect(
        db.attributeDefinitionVersion.create({ data: versionData(definition.id, overrides) }),
      ).rejects.toThrow();
    }
    const version = await db.attributeDefinitionVersion.create({
      data: versionData(definition.id, { dataType: "SINGLE_SELECT" }),
    });
    for (const overrides of [
      { key: "Bad_Key" },
      { labelTh: " " },
      { labelEn: "\t" },
      { sortOrder: -1 },
    ]) {
      await expect(
        db.attributeOption.create({ data: optionData(version.id, overrides) }),
      ).rejects.toThrow();
    }
  });

  test("enforces references and restricted deletion and rolls back an incomplete definition", async () => {
    await expect(
      db.attributeDefinition.create({ data: definitionData({ createdById: randomUUID() }) }),
    ).rejects.toMatchObject({ code: "P2003" });
    await expect(
      db.attributeDefinitionVersion.create({ data: versionData(randomUUID()) }),
    ).rejects.toMatchObject({ code: "P2003" });
    const definition = await db.attributeDefinition.create({ data: definitionData() });
    const version = await db.attributeDefinitionVersion.create({
      data: versionData(definition.id),
    });
    await db.attributeTypeAssignment.create({
      data: { versionId: version.id, propertyTypeId: propertyType.id },
    });
    await expect(
      db.attributeDefinition.delete({ where: { id: definition.id } }),
    ).rejects.toMatchObject({ code: "P2003" });
    await expect(
      db.attributeDefinitionVersion.delete({ where: { id: version.id } }),
    ).rejects.toMatchObject({ code: "P2003" });
    await expect(db.propertyType.delete({ where: { id: propertyType.id } })).rejects.toMatchObject({
      code: "P2003",
    });
    const key = `fixture-${randomUUID()}`;
    await expect(
      db.$transaction(async (tx) => {
        const created = await tx.attributeDefinition.create({ data: definitionData({ key }) });
        const snapshot = await tx.attributeDefinitionVersion.create({
          data: versionData(created.id),
        });
        await tx.attributeTypeAssignment.create({
          data: { versionId: snapshot.id, propertyTypeId: randomUUID() },
        });
      }),
    ).rejects.toMatchObject({ code: "P2003" });
    expect(await db.attributeDefinition.count({ where: { key } })).toBe(0);
  });
});
