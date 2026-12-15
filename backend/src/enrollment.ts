import { z } from "zod";
import { check, found, Tx } from "./core";

export const classCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6,12}$/);

export async function joinClass(tx: Tx, studentId: string, code: string) {
  await tx.$queryRaw`SELECT id FROM "Class" WHERE code=${code} FOR UPDATE`;
  const cls = found(await tx.class.findUnique({ where: { code } }));
  check(!cls.archived);
  const key = { classId: cls.id, studentId };
  const where = { classId_studentId: key };
  const old = await tx.enrollment.findUnique({ where });
  if (old?.status === "active" || old?.status === "pending") return old;
  const status =
    cls.autoJoin || old?.status === "invited" ? "active" : "pending";
  return tx.enrollment.upsert({
    where,
    create: { ...key, status },
    update: { status },
  });
}
