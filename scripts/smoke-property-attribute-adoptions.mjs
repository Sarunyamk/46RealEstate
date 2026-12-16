import assert from "node:assert/strict";

// Runs on the disposable write fixture after its current-page edit checks.
export async function smokePropertyAttributeAdoptions({ db, property, fields, get, patch, send }) {
  const snapshot = async () => ({
    property: await db.property.findUniqueOrThrow({ where: { id: property.id } }),
    values: await db.propertyAttributeValue.findMany({
      where: { propertyId: property.id },
      orderBy: { id: "asc" },
    }),
    events: await db.auditEvent.findMany({
      where: { targetId: property.id },
      orderBy: { id: "asc" },
    }),
  });
  const data = await (await get()).json(),
    before = await snapshot();
  assert.equal(data.propertyVersion, 4);
  const target = (index) =>
    data.items.find((item) => item.definitionId === fields[index].id).newerVersion;
  assert.equal(target(0).labelTh, "FUTURE-LABEL-NOT-DISPLAYED");
  assert.equal(target(3).options[0].key, "future");
  for (const hidden of ["labelEn", "createdById", "definitionVersionId", "tokenDigest"])
    assert.ok(!JSON.stringify(data).includes(hidden), hidden);
  const adopt = (index, value) => ({
    operation: "adopt",
    definitionId: fields[index].id,
    definitionVersionId: target(index).versionId,
    value,
  });
  const set = (index, value) => ({
    operation: "set",
    definitionId: fields[index].id,
    definitionVersionId: fields[index].versionId,
    value,
  });
  // A removed option rejects the entire page, including otherwise valid adoption/set.
  assert.equal(
    (
      await patch({
        expectedPropertyVersion: 4,
        changes: [adopt(0, "Must roll back"), adopt(3, "pool"), set(1, "2.00")],
      })
    ).status,
    400,
  );
  assert.deepEqual(await snapshot(), before);
  const currentText = before.values.find(
    (value) => value.definitionId === fields[0].id && value.retiredAt === null,
  );
  const changes = [
    adopt(0, currentText.value),
    adopt(3, "future"),
    set(1, "2.00"),
    { operation: "clear", definitionId: fields[4].id },
  ];
  assert.equal((await patch({ expectedPropertyVersion: 4, changes })).status, 200);
  const after = await snapshot();
  assert.equal(after.property.version, 5);
  assert.equal(after.events.length, before.events.length + 1);
  const current = (index) =>
    after.values.find(
      (value) => value.definitionId === fields[index].id && value.retiredAt === null,
    );
  assert.equal(current(0).value, currentText.value);
  assert.equal(current(0).definitionVersionId, target(0).versionId);
  assert.notEqual(
    current(0).id,
    currentText.id,
    "same-value adoption still creates historical transition",
  );
  assert.ok(after.values.find((value) => value.id === currentText.id).retiredAt);
  assert.equal(current(3).value, "future");
  assert.equal(current(1).value, "2.00");
  assert.equal(current(4), undefined);
  assert.equal((await patch({ expectedPropertyVersion: 4, changes })).status, 409);
  assert.equal(
    (await patch({ expectedPropertyVersion: 5, changes: [adopt(0, currentText.value)] })).status,
    409,
  );
  assert.deepEqual(await snapshot(), after);

  // A newly revised target invalidates an already-open review; do not auto-upgrade it.
  const { key: _key, dataType: _type, ...input } = fields[0].input;
  await send(
    `/attribute-definitions/${fields[0].id}`,
    { expectedVersion: 2, snapshot: { ...input, labelTh: "Demo target three" } },
    undefined,
    200,
    "PUT",
  );
  const next = await (await get()).json();
  const obsolete = next.items.find((item) => item.definitionId === fields[0].id).newerVersion;
  await send(
    `/attribute-definitions/${fields[0].id}`,
    { expectedVersion: 3, snapshot: { ...input, labelTh: "Demo target four" } },
    undefined,
    200,
    "PUT",
  );
  assert.equal(
    (
      await patch({
        expectedPropertyVersion: 5,
        changes: [
          {
            operation: "adopt",
            definitionId: fields[0].id,
            definitionVersionId: obsolete.versionId,
            value: currentText.value,
          },
          set(1, "3.00"),
        ],
      })
    ).status,
    409,
  );
  assert.deepEqual(await snapshot(), after);
  console.log(
    "Back Office explicit Attribute adoption: bounded targets, atomic mixed batch, same-value transition, removed options and stale target smoke passed",
  );
}
