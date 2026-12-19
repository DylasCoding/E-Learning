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
import { randomInt } from "node:crypto";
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
import { classCode, joinClass } from "./enrollment";

const fields = z.strictObject({
  name,
  subject: name,
  courseCode: z.string().trim().max(60).optional(),
  description: z.string().trim().max(2000).optional(),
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
export function eligible(u: Actor): Prisma.AssignmentWhereInput {
  return {
    class: scope(u),
    ...(u.role === "student"
      ? {
          published: true,
          OR: [
            { targets: { none: {} } },
            { targets: { some: { studentId: u.id } } },
          ],
        }
      : {}),
  };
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

const classCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function joinCode(body: unknown) {
  return parse(z.strictObject({ code: classCode }), body).code;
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
            code: Array.from(
              { length: 6 },
              () => classCodeAlphabet[randomInt(classCodeAlphabet.length)],
            ).join(""),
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
  private async withCovers<T extends { id: string }>(classes: T[]) {
    if (!classes.length) return [];
    const covers = await this.db.attachment.findMany({
      where: {
        resourceId: { in: classes.map((c) => c.id) },
        kind: "cover",
        status: "ready",
      },
      select: { id: true, resourceId: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      distinct: ["resourceId"],
    });
    const ids = new Map(covers.map((file) => [file.resourceId, file.id]));
    return classes.map((c) => ({ ...c, coverId: ids.get(c.id) ?? null }));
  }
  @Get() async list(@Me() u: Actor, @Query() query: unknown) {
    const { search, archived, subject, semester, ...pagination } = parse(
      z.strictObject({
        ...page,
        archived: z.enum(["true", "false"]).optional(),
        search: name.optional(),
        subject: name.optional(),
        semester: name.optional(),
      }),
      query,
    );
    const classes = await this.db.class.findMany({
      ...pagination,
      where: {
        ...scope(u),
        archived: archived === undefined ? undefined : archived === "true",
        subject,
        semester: semester
          ? { contains: semester, mode: "insensitive" }
          : undefined,
        OR: search
          ? [
              { name: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
              { subject: { contains: search, mode: "insensitive" } },
              { courseCode: { contains: search, mode: "insensitive" } },
            ]
          : undefined,
      },
      include: {
        ...summary,
        _count: {
          select: {
            ...summary._count.select,
            ...(u.role === "student" && {
              assignments: {
                where: {
                  published: true,
                  OR: [
                    { targets: { none: {} } },
                    { targets: { some: { studentId: u.id } } },
                  ],
                  AND: [
                    {
                      OR: [
                        { dueAt: { gt: new Date() } },
                        { late: true, kind: "essay" },
                      ],
                    },
                    {
                      submissions: {
                        none: { withdrawnAt: null, studentId: u.id },
                      },
                    },
                    {
                      attempts: {
                        none: { studentId: u.id, finishedAt: { not: null } },
                      },
                    },
                  ],
                },
              },
            }),
          },
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return this.withCovers(classes);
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
  @Post("join-preview")
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  async preview(@Me() u: Actor, @Body() body: unknown) {
    requireRole(u, "student");
    const code = joinCode(body);
    const cls = found(
      await this.db.class.findFirst({
        where: { code, archived: false },
        select: {
          id: true,
          name: true,
          semester: true,
          autoJoin: true,
          ...summary,
          lecturer: { select: { fullName: true } },
          enrollments: { where: { studentId: u.id }, select: { status: true } },
        },
      }),
    );
    const { enrollments, id, ...preview } = cls;
    const status = enrollments[0]?.status ?? null;
    return { ...preview, status, classId: status === "active" ? id : null };
  }
  @Post("join")
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  join(@Me() u: Actor, @Body() body: unknown) {
    requireRole(u, "student");
    const code = joinCode(body);
    return this.db.$transaction((tx) => joinClass(tx, u.id, code));
  }
  @Get(":id") async detail(@Me() u: Actor, @Param("id") cid: string) {
    const cls = await access(this.db, u, cid);
    const [result] = await this.withCovers([cls]);
    if (u.role === "student") return result;
    const pendingCount = await this.db.enrollment.count({
      where: { classId: cid, status: "pending" },
    });
    return { ...result, pendingCount };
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
    const { status, search, ...p } = parse(
      z.strictObject({
        ...page,
        status: z.enum(["active", "pending", "invited"]).optional(),
        search: z.string().trim().max(120).optional(),
      }),
      query,
    );
    await access(this.db, u, classId);
    if (status && status !== "active") requireRole(u, "lecturer");
    return this.db.enrollment.findMany({
      ...p,
      where: {
        classId,
        status: status ?? "active",
        student: search
          ? {
              OR: [
                { fullName: { contains: search, mode: "insensitive" } },
                ...(u.role === "lecturer"
                  ? [{ email: search.toLowerCase() }, { phone: search }]
                  : []),
              ],
            }
          : undefined,
      },
      include: {
        student: { select: { ...person, studentCode: u.role === "lecturer" } },
      },
      orderBy: [{ student: { fullName: "asc" } }, { studentId: "asc" }],
    });
  }
  @Get(":id/enrollments/:studentId") async member(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Param("studentId") studentId: string,
  ) {
    await access(this.db, u, classId, false, true);
    const row = found(
      await this.db.enrollment.findFirst({
        where: { classId, studentId, status: "active" },
        select: {
          student: { select: { ...person, studentCode: true } },
          lecturerNote: { select: { content: true } },
        },
      }),
    );
    return { student: row.student, note: row.lecturerNote?.content ?? "" };
  }
  @Patch(":id/enrollments/:studentId/note") note(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Param("studentId") studentId: string,
    @Body() body: unknown,
  ) {
    const { content } = parse(
      z.strictObject({ content: z.string().trim().max(1000) }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const key = { classId, studentId };
      found(
        await tx.enrollment.findFirst({ where: { ...key, status: "active" } }),
      );
      return tx.lecturerNote.upsert({
        where: { classId_studentId: key },
        create: { ...key, content },
        update: { content },
        select: { content: true },
      });
    });
  }
  @Post(":id/enrollments/:studentId/remove") removeMember(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Param("studentId") studentId: string,
    @Body() body: unknown,
  ) {
    parse(z.strictObject({}), body);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const updated = await tx.enrollment.updateMany({
        where: { classId, studentId, status: "active" },
        data: { status: "left" },
      });
      check(updated.count === 1);
      return { status: "left" };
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
