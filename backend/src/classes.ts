import {
  Controller,
  Body,
  Param,
  Query,
  Get,
  Post,
  Patch,
  ConflictException,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import {
  Db,
  Tx,
  Actor,
  check,
  found,
  parse,
  page,
  name,
  requireRole,
  id,
} from "./core";
import { Me } from "./auth";

const fields = z.strictObject({
  name,
  subject: name,
  semester: name,
  room: z.string().trim().max(120).optional(),
  scheduleText: z.string().trim().max(240).optional(),
  autoJoin: z.boolean().optional(),
});
export const person = { id: true, fullName: true };
const summary = {
  lecturer: { select: person },
  _count: { select: { enrollments: { where: { status: "active" as const } } } },
};
export function scope(u: Actor): Prisma.ClassWhereInput {
  return u.role === "lecturer"
    ? { lecturerId: u.id }
    : { enrollments: { some: { studentId: u.id, status: "active" } } };
}
export async function access(
  tx: Tx,
  u: Actor,
  classId: string,
  write = false,
  owner = false,
) {
  if (owner) requireRole(u, "lecturer");
  if (write)
    await tx.$queryRaw`SELECT id FROM "Class" WHERE id=${classId} FOR UPDATE`;
  const cls = found(
    await tx.class.findFirst({
      where: { id: classId, ...scope(u) },
      include: summary,
    }),
  );
  if (write) check(!cls.archived, "Lớp đã lưu trữ");
  return cls;
}
@Controller("classes")
export class Classes {
  constructor(private db: Db) {}
  @Post() async create(@Me() u: Actor, @Body() body: unknown) {
    requireRole(u, "lecturer");
    const data = parse(fields, body);
    for (let i = 0; i < 3; i++) {
      try {
        return await this.db.class.create({
          data: {
            ...data,
            code: randomBytes(5).toString("hex").toUpperCase(),
            lecturerId: u.id,
          },
          include: summary,
        });
      } catch (e) {
        if (!(
          e instanceof Prisma.PrismaClientKnownRequestError &&
          e.code === "P2002"
        ))
          throw e;
      }
    }
    throw new ConflictException();
  }
  @Get() list(@Me() u: Actor, @Query() query: unknown) {
    const { search, archived, ...pagination } = parse(
      z.strictObject({
        ...page,
        archived: z.enum(["true", "false"]).optional(),
        search: name.optional(),
      }),
      query,
    );
    return this.db.class.findMany({
      ...pagination,
      where: {
        ...scope(u),
        archived: archived === undefined ? undefined : archived === "true",
        name: { contains: search, mode: "insensitive" },
      },
      include: summary,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
  }
  @Get("requests") requests(@Me() u: Actor) {
    requireRole(u, "student");
    return this.db.enrollment.findMany({
      where: {
        studentId: u.id,
        status: { in: ["invited", "pending", "rejected"] },
        class: { archived: false },
      },
      include: { class: { select: { name: true, code: true } } },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });
  }
  @Post("join")
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  join(@Me() u: Actor, @Body() body: unknown) {
    requireRole(u, "student");
    const { code } = parse(
      z.strictObject({
        code: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z0-9]{6,12}$/),
      }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Class" WHERE code=${code} FOR UPDATE`;
      const cls = found(await tx.class.findUnique({ where: { code } }));
      check(!cls.archived);
      const key = { classId: cls.id, studentId: u.id };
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
    });
  }
  @Get(":id") detail(@Me() u: Actor, @Param("id") cid: string) {
    return access(this.db, u, cid);
  }
  @Patch(":id") update(
    @Me() u: Actor,
    @Param("id") cid: string,
    @Body() body: unknown,
  ) {
    const data = parse(
      fields.partial().extend({
        archived: z.literal(true).optional(),
        chatDisabled: z.boolean().optional(),
      }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      await access(tx, u, cid, true, true);
      return tx.class.update({ where: { id: cid }, data, include: summary });
    });
  }
  @Get(":id/enrollments") async roster(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Query() query: unknown,
  ) {
    const { status, ...p } = parse(
      z.strictObject({
        ...page,
        status: z.enum(["active", "pending", "invited"]).optional(),
      }),
      query,
    );
    await access(this.db, u, classId);
    if (status && status !== "active") requireRole(u, "lecturer");
    return this.db.enrollment.findMany({
      ...p,
      where: { classId, status: status ?? "active" },
      include: {
        student: { select: { ...person, studentCode: u.role === "lecturer" } },
      },
      orderBy: { studentId: "asc" },
    });
  }
  @Post(":id/invite") invite(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { email } = parse(
      z.strictObject({ email: z.email().toLowerCase() }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const studentId = found(
        await tx.user.findFirst({
          where: { email, verified: true, role: "student" },
        }),
      ).id;
      const where = { classId_studentId: { classId, studentId } };
      const old = await tx.enrollment.findUnique({ where });
      check(!old || ["left", "rejected"].includes(old.status));
      return tx.enrollment.upsert({
        where,
        create: { classId, studentId, status: "invited" },
        update: { status: "invited" },
      });
    });
  }
  @Post(":id/decision") decision(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { studentId, status } = parse(
      z.strictObject({ studentId: id, status: z.enum(["active", "rejected"]) }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      check(
        (
          await tx.enrollment.updateMany({
            where: { classId, studentId, status: "pending" },
            data: { status },
          })
        ).count,
      );
      return { status };
    });
  }
  @Post(":id/leave") leave(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    parse(z.strictObject({}), body);
    requireRole(u, "student");
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true);
      return tx.enrollment.update({
        where: { classId_studentId: { classId, studentId: u.id } },
        data: { status: "left" },
      });
    });
  }
}
