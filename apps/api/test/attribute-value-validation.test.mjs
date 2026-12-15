import { describe, test, expect } from "vitest";
import {
  validateAttributeValue,
  attributeValueRulesAreValid,
  attributeValuesEquivalent,
} from "../dist/modules/property-schema/schemas/attribute-value.schema.js";
import { attributeDefinitionInputSchema } from "../dist/modules/property-schema/schemas/attribute-definition.schema.js";

const rules = (dataType, validation = {}, optionKeys = []) => ({
  dataType,
  validation,
  optionKeys,
});
const valid = (definition, value) =>
  expect(validateAttributeValue(definition, value)).toEqual({ status: "valid", value });
const invalid = (definition, value) =>
  expect(validateAttributeValue(definition, value)).toEqual({ status: "invalid-value" });

describe("Property Schema Attribute Value validation", () => {
  test("compares meaning without rewriting numeric representations, selection order or exact text", () => {
    for (const [definition, before, after, expected] of [
      [rules("NUMBER"), "1", "1.000000", true],
      [rules("NUMBER"), "-0", "0.00", true],
      [rules("NUMBER"), "999999999999.999998", "999999999999.999999", false],
      [rules("NUMBER"), "bad", "1", false],
      [rules("NUMBER"), 1, "1", false],
      [rules("MULTI_SELECT", {}, ["garden", "pool"]), ["garden", "pool"], ["pool", "garden"], true],
      [rules("MULTI_SELECT", {}, ["garden", "pool"]), ["garden"], ["pool"], false],
      [rules("MULTI_SELECT", {}, ["garden"]), ["garden", "garden"], ["garden"], false],
      [rules("TEXT"), "Demo ", "Demo", false],
      [rules("TEXT"), "Demo", "Demo", true],
      [rules("BOOLEAN"), false, false, true],
      [rules("BOOLEAN"), false, "false", false],
      [rules("DATE"), "2024-02-29", "2024-02-29", true],
    ])
      expect(attributeValuesEquivalent(definition, before, after)).toBe(expected);
  });
  test("validates read metadata without manufacturing a candidate value", () => {
    for (const kind of ["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"])
      expect(
        attributeValueRulesAreValid(rules(kind, {}, kind.includes("SELECT") ? ["garden"] : [])),
      ).toBe(true);
    for (const definition of [
      rules("__proto__"),
      rules("constructor"),
      rules("TEXT", { secret: "private" }),
      rules("MULTI_SELECT", { minSelected: 2 }, ["garden"]),
      { ...rules("TEXT"), optionKeys: undefined },
    ])
      expect(attributeValueRulesAreValid(definition)).toBe(false);
  });
  test("preserves text exactly and applies configured length bounds without trimming or coercion", () => {
    for (const value of ["Demo สวน", "  Demo text  ", "Demo\nหลายบรรทัด", "", " "])
      valid(rules("TEXT"), value);
    const bounded = rules("TEXT", { minLength: 2, maxLength: 3 });
    for (const value of ["ab", "abc", "สวน"]) valid(bounded, value);
    for (const value of ["", "a", "abcd", 123, false, {}, []]) invalid(bounded, value);
    valid(rules("TEXT"), "ก".repeat(10000));
    invalid(rules("TEXT"), "ก".repeat(10001));
  });

  test("uses the pinned Zod Unicode length behavior for astral characters", () => {
    // Zod 4.6 counts Unicode code points; no UTF-16 length reimplementation.
    valid(rules("TEXT", { maxLength: 1 }), "😀");
    invalid(rules("TEXT", { maxLength: 1 }), "😀😀");
  });

  test("compares decimals exactly at micro-unit boundaries beyond JS safe integer precision", () => {
    const definition = rules("NUMBER", { min: "999999999999.999998", max: "999999999999.999999" });
    valid(definition, "999999999999.999998");
    valid(definition, "999999999999.999999");
    invalid(definition, "999999999999.999997");
    invalid(definition, "1000000000000");
    valid(rules("NUMBER", { min: "-0.000002", max: "-0.000001" }), "-0.000002");
    invalid(rules("NUMBER", { min: "-0.000002", max: "-0.000001" }), "0");
    valid(rules("NUMBER", { min: "0", max: "0" }), "-0.000000");
    valid(rules("NUMBER"), "1.230000");
  });

  test("enforces integer semantics without banning a zero fractional representation", () => {
    const integer = rules("NUMBER", { integer: true });
    for (const value of ["0", "-1", "1.000000", "-999999999999.000000"]) valid(integer, value);
    for (const value of ["0.000001", "-1.000001", "1.5"]) invalid(integer, value);
  });

  test("rejects unsafe decimal representations without throwing from BigInt", () => {
    for (const value of [
      0,
      1.1,
      NaN,
      Infinity,
      "NaN",
      "Infinity",
      "1e3",
      "+1",
      "01",
      ".1",
      "1.",
      "1.0000001",
      " 1",
      "1 ",
      "x",
      "9".repeat(5000),
      {},
      true,
    ])
      invalid(rules("NUMBER"), value);
  });

  test("accepts actual boolean false and rejects truthy string/number conversion", () => {
    for (const value of [true, false]) valid(rules("BOOLEAN"), value);
    for (const value of ["false", "true", "0", 0, 1, [], {}]) invalid(rules("BOOLEAN"), value);
  });

  test("selects by stable key from the supplied saved-version options only", () => {
    const old = rules("SINGLE_SELECT", {}, ["garden"]);
    const latest = rules("SINGLE_SELECT", {}, ["pool"]);
    valid(old, "garden");
    invalid(latest, "garden");
    valid(latest, "pool");
    invalid(old, "pool");
    for (const value of ["สวน", "Garden", " garden", "garden ", ["garden"], {}, ""])
      invalid(old, value);
  });

  test("bounds multi-select, rejects duplicate/unknown/nested entries and preserves selection order", () => {
    const definition = rules("MULTI_SELECT", { minSelected: 1, maxSelected: 2 }, [
      "garden",
      "pool",
      "gym",
    ]);
    valid(definition, ["pool", "garden"]);
    valid(definition, ["garden"]);
    for (const value of [
      [],
      ["garden", "pool", "gym"],
      ["garden", "garden"],
      ["unknown"],
      [["garden"]],
      [true],
      "garden",
      {},
    ])
      invalid(definition, value);
    valid(rules("MULTI_SELECT", {}, ["garden"]), []);
    const keys = Array.from({ length: 50 }, (_, index) => "option-" + index);
    valid(rules("MULTI_SELECT", {}, keys), keys);
  });

  test("validates real date-only calendar values, leap days and inclusive bounds without timezone conversion", () => {
    const definition = rules("DATE", { min: "2024-02-28", max: "2024-03-01" });
    for (const value of ["2024-02-28", "2024-02-29", "2024-03-01"]) valid(definition, value);
    for (const value of [
      "2024-02-27",
      "2024-03-02",
      "2023-02-29",
      "2024-02-30",
      "2024-13-01",
      "2024-2-29",
      "2024-02-29T00:00:00Z",
      new Date("2024-02-29"),
      20240229,
    ])
      invalid(definition, value);
    invalid(rules("DATE"), "1900-02-29");
    valid(rules("DATE"), "2000-02-29");
  });

  test.each(["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"])(
    "does not interpret null/undefined as an implicit clear for %s",
    (dataType) => {
      const definition = rules(dataType, {}, dataType.includes("SELECT") ? ["garden"] : []);
      invalid(definition, null);
      invalid(definition, undefined);
    },
  );

  test("rejects malformed or impossible rule configurations rather than validating against a fallback", () => {
    for (const definition of [
      rules("TEXT", { minLength: 3, maxLength: 2 }),
      rules("TEXT", { maxLength: 10001 }),
      rules("NUMBER", { min: "1.000001", max: "1" }),
      rules("NUMBER", { min: "bad", max: "1" }),
      rules("NUMBER", { integer: "true" }),
      rules("NUMBER", { min: 1 }),
      rules("BOOLEAN", { surprise: true }),
      rules("DATE", { min: "2024-02-30" }),
      rules("DATE", { min: "2025-01-01", max: "2024-01-01" }),
      rules("SINGLE_SELECT", {}, []),
      rules("SINGLE_SELECT", {}, ["garden", "garden"]),
      rules("MULTI_SELECT", { minSelected: 2 }, ["garden"]),
      rules("MULTI_SELECT", { maxSelected: 2 }, ["garden"]),
      rules("MULTI_SELECT", { minSelected: 3, maxSelected: 2 }, ["garden", "pool"]),
      rules("TEXT", {}, ["garden"]),
      rules("SINGLE_SELECT", {}, ["GARDEN"]),
      rules(
        "SINGLE_SELECT",
        {},
        Array.from({ length: 51 }, (_, i) => "option-" + i),
      ),
      rules("NOT_SUPPORTED"),
      rules("TEXT", { executableRule: "return true" }),
    ])
      expect(validateAttributeValue(definition, "Demo private input")).toEqual({
        status: "invalid-definition",
      });
  });

  test("shares rule acceptance with definition intake and returns no raw payload in failures", () => {
    const base = {
      key: "demo-extra",
      labelTh: "Demo",
      labelEn: "Demo",
      propertyTypeIds: ["12345678-1234-4234-8234-123456789012"],
    };
    for (const [dataType, validation, value, optionKeys] of [
      ["TEXT", { minLength: 2, maxLength: 3 }, "ab", []],
      ["NUMBER", { min: "-1.000001", max: "1.000001" }, "1.000001", []],
      ["BOOLEAN", {}, false, []],
      ["SINGLE_SELECT", {}, "garden", ["garden"]],
      ["MULTI_SELECT", { maxSelected: 1 }, ["garden"], ["garden"]],
      ["DATE", { min: "2024-01-01" }, "2024-01-01", []],
    ]) {
      const parsed = attributeDefinitionInputSchema.parse({
        ...base,
        dataType,
        validation,
        options: optionKeys.map((key) => ({ key, labelTh: "Demo", labelEn: "Demo" })),
      });
      valid(
        rules(
          parsed.dataType,
          parsed.validation,
          parsed.options.map((option) => option.key),
        ),
        value,
      );
    }
    for (const [dataType, validation] of [
      ["TEXT", { minLength: 3, maxLength: 2 }],
      ["NUMBER", { min: "2", max: "1" }],
      ["DATE", { min: "2025-01-01", max: "2024-01-01" }],
    ])
      expect(
        attributeDefinitionInputSchema.safeParse({ ...base, dataType, validation }).success,
      ).toBe(false);
    expect(validateAttributeValue(rules("NUMBER"), "Demo private input")).toEqual({
      status: "invalid-value",
    });
  });
});
