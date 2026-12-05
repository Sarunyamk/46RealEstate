export async function ensureInternalRole(db, key) {
  await db.role.createMany({ data: [{ key }], skipDuplicates: true });
  return db.role.findUniqueOrThrow({ where: { key } });
}
