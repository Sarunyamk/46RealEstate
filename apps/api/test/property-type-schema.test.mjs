import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)("Property Type schema", () => {
  let prisma;
  let creator;

  beforeAll(async () => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
    creator = await prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Property Type creator fixture",
        role: { create: { key: randomUUID() } },
      },
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  function typeData(overrides = {}) {
    return {
      key: `fixture-${randomUUID()}`,
      group: "RESIDENTIAL",
      nameTh: "คอนโดมิเนียมทดสอบ",
      nameEn: "Condominium fixture",
      createdById: creator.id,
      ...overrides,
    };
  }

  test("stores bilingual names and creator, keeps the key after archive, and tracks timestamps", async () => {
    const initial = new Date("2020-01-01T00:00:00Z");
    const type = await prisma.propertyType.create({
      data: { ...typeData(), createdAt: initial, updatedAt: initial },
    });
    expect(type).toMatchObject({
      nameTh: "คอนโดมิเนียมทดสอบ",
      nameEn: "Condominium fixture",
      group: "RESIDENTIAL",
      createdById: creator.id,
      archivedAt: null,
    });
    const archivedAt = new Date();
    const archived = await prisma.propertyType.update({
      where: { id: type.id },
      data: { archivedAt },
    });
    expect(archived).toMatchObject({ key: type.key, createdAt: initial, archivedAt });
    expect(archived.updatedAt.getTime()).toBeGreaterThan(initial.getTime());
    await expect(
      prisma.propertyType.create({ data: typeData({ key: type.key, group: "COMMERCIAL" }) }),
    ).rejects.toMatchObject({ code: "P2002" });
    await expect(prisma.internalUser.delete({ where: { id: creator.id } })).rejects.toMatchObject({
      code: "P2003",
    });
  });

  test("rejects a non-canonical key, blank label, and unknown creator in PostgreSQL", async () => {
    await expect(
      prisma.propertyType.create({ data: typeData({ key: "Invalid_Key" }) }),
    ).rejects.toThrow(/chk_property_types_key_canonical/);
    await expect(
      prisma.propertyType.create({ data: typeData({ nameTh: "\t \n" }) }),
    ).rejects.toThrow(/chk_property_types_labels_not_blank/);
    await expect(
      prisma.propertyType.create({ data: typeData({ createdById: randomUUID() }) }),
    ).rejects.toMatchObject({ code: "P2003" });
  });
});
