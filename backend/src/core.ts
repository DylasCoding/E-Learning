import {
  BadRequestException,
  Injectable,
  OnModuleDestroy,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from "@nestjs/common";
import { Prisma, PrismaClient, Role } from "@prisma/client";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";

@Injectable()
export class Db extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
export type Tx = Prisma.TransactionClient;
export type Actor = { id: string; role: Role; sessionId: string };
export async function withFiles<T extends { id: string }>(
  db: Tx,
  kind: "submission" | "leave" | "meeting" | "essayDraft",
  rows: T[],
) {
  const files = await db.attachment.findMany({
    where: { kind, status: "ready", resourceId: { in: rows.map((r) => r.id) } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      filename: true,
      resourceId: true,
      id: true,
      mime: true,
      size: true,
      ownerId: true,
    },
  });
  const groups = new Map<string, typeof files>();
  for (const f of files) {
    if (!groups.has(f.resourceId)) groups.set(f.resourceId, []);
    groups.get(f.resourceId)!.push(f);
  }
  return rows.map((r) => ({ ...r, files: groups.get(r.id) ?? [] }));
}
export const name = z.string().trim().min(1).max(160);
export const text = z.string().trim().min(1).max(10000);
export const id = z.uuid();
export const date = z.iso
  .datetime({ offset: true })
  .transform((v) => new Date(v));
export const page = {
  skip: z.coerce.number().int().min(0).default(0),
  take: z.coerce.number().int().min(1).max(100).default(50),
};
export function parse<S extends z.ZodType>(schema: S, value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new BadRequestException(
      "Dữ liệu không hợp lệ: " +
        result.error.issues.map((i) => i.path.join(".")).join(", "),
    );
  return result.data;
}
export function found<T>(v: T | null | undefined): T {
  if (v == null) throw new NotFoundException();
  return v;
}
export function requireRole(user: Actor, role: Role) {
  if (user.role !== role) throw new ForbiddenException();
}
export function check(ok: unknown, message = "Thao tác không hợp lệ") {
  if (!ok) throw new ConflictException(message);
}
export function digest(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}
export const secret = () => randomBytes(32).toString("hex");
export async function hash(password: string, salt = secret()) {
  const result = await new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
  return salt + ":" + result.toString("hex");
}
export async function matches(password: string, stored: string) {
  const result = await hash(password, stored.split(":")[0]);
  return timingSafeEqual(Buffer.from(result), Buffer.from(stored));
}
export const config = () =>
  parse(
    z.object({
      DATABASE_URL: z.url().startsWith("postgres"),
      JWT_SECRET: z.string().min(32),
      WEB_ORIGIN: z.url().refine((v) => new URL(v).origin === v),
      PORT: z.coerce.number().int().min(1).max(65535).default(3049),
      NODE_ENV: z
        .enum(["production", "development", "test"])
        .default("development"),
    }),
    process.env,
  );
