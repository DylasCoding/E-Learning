import { Body, Controller, Get, Post, Param, Query } from "@nestjs/common";
import { z } from "zod";
import { access, person, scope } from "./classes";
import { Me } from "./auth";
import {
  Actor,
  Db,
  withFiles,
  Tx,
  found,
  name,
  text,
  parse,
  requireRole,
  page,
  date,
  id,
  check,
} from "./core";
import { notify } from "./content";
import { eligible } from "./assessments";
export const period = z
  .strictObject({ title: name, startsAt: date, endsAt: date })
  .refine((v) => v.startsAt < v.endsAt);
const mark = z.enum(["present", "absent", "late", "excused"]);
async function session(tx: Tx, u: Actor, id: string, owner = false) {
  const meeting = found(
    await tx.meeting.findFirst({ where: { id, class: scope(u) } }),
  );
  await access(tx, u, meeting.classId, true, owner);
  return meeting;
}
const filters = z
  .strictObject({
    ...page,
    from: date.optional(),
    to: date.optional(),
    studentId: id.optional(),
  })
  .refine((v) => !v.from || !v.to || v.from < v.to);
export async function report(
  db: Db,
  u: Actor,
  classId: string,
  query: unknown,
  exportPage = false,
) {
  const cls = await access(db, u, classId);
  const { from, to, studentId, ...pagination } = parse(filters, query);
  if (u.role === "student") check(!studentId || studentId === u.id);
  const where = {
    classId,
    status: "active" as const,
    studentId: u.role === "student" ? u.id : studentId,
  };
  const range = { gte: from, lt: to };
  const roster = await db.enrollment.findMany({
    where,
    ...pagination,
    include: { student: { select: person } },
    orderBy: { studentId: "asc" },
  });
  const total = await db.enrollment.count({ where });
  const own = { in: roster.map((r) => r.studentId) };
  // The gradebook summary spans the filtered class. Exports only consume rows.
  const gradeIds =
    exportPage || roster.length === total
      ? own
      : {
          in: (
            await db.enrollment.findMany({
              where,
              select: { studentId: true },
            })
          ).map((e) => e.studentId),
        };
  const tasks = await db.assignment.findMany({
    where: { ...eligible(u), classId, published: true, dueAt: range },
    select: {
      id: true,
      title: true,
      released: true,
      targets: { select: { studentId: true } },
      submissions: {
        where: { studentId: gradeIds },
        orderBy: { createdAt: "desc" },
        select: {
          studentId: true,
          grades: {
            where: { state: { not: "draft" } },
            select: { state: true, score: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
      attempts: {
        where: { studentId: gradeIds, finishedAt: { not: null } },
        orderBy: { number: "desc" },
        select: { studentId: true, score: true },
      },
    },
  });
  const meetings = await db.attendance.findMany({
    where: { studentId: own, meeting: { classId, startsAt: range } },
  });
  const lessons = await db.lesson.findMany({
    where: {
      chapter: { classId },
      publishAt: { gte: from, lt: to, lte: new Date() },
    },
    select: { progress: { where: { studentId: own, completed: true } } },
  });
  const members = new Set(gradeIds.in);
  let submitted = 0,
    expected = 0;
  const distribution = [0, 0, 0];
  const summaries = tasks.map((task) => {
    const targets = task.targets.length
      ? new Set(
          task.targets.map((t) => t.studentId).filter((id) => members.has(id)),
        )
      : null;
    expected += targets?.size ?? members.size;
    // Newest submissions and finished attempts come first, even if ungraded.
    const results = new Map<string, number | null>();
    for (const { studentId, grades } of task.submissions) {
      if (!results.has(studentId))
        results.set(
          studentId,
          grades[0]?.state === "published" ? grades[0].score : null,
        );
    }
    for (const { studentId, score } of task.attempts) {
      if (!results.has(studentId))
        results.set(studentId, task.released ? score : null);
    }
    for (const [id, score] of results) {
      if (targets && !targets.has(id)) continue;
      submitted++;
      if (score !== null) distribution[score < 5 ? 0 : score < 8 ? 1 : 2]++;
    }
    return { id: task.id, title: task.title, targets, results };
  });
  const rows = roster.map(({ studentId: s, student }) => {
    const completed = lessons.filter((l) =>
      l.progress.some((p) => p.studentId === s),
    ).length;
    const attendance = meetings.filter((m) => m.studentId === s);
    const counts = Object.fromEntries(
      mark.options.map((key) => [
        key,
        attendance.filter((r) => r.status === key).length,
      ]),
    );
    const grades = summaries.flatMap(({ id, title, targets, results }) =>
      targets && !targets.has(s)
        ? []
        : [
            {
              id,
              title,
              submitted: results.has(s),
              score: results.get(s) ?? null,
            },
          ],
    );
    const scores = grades.flatMap((g) => (g.score === null ? [] : [g.score]));
    const average = scores.length
      ? scores.reduce((a, b) => a + b, 0) / scores.length
      : null;
    return {
      student,
      grades,
      average,
      atRisk: counts.absent >= 2 || (average !== null && average < 5),
      counts,
      completed,
      lessons: lessons.length,
      firstLesson: completed > 0,
    };
  });
  return {
    className: cls.name,
    total,
    rows,
    submitted,
    expected,
    distribution,
  };
}
@Controller()
export class Learning {
  constructor(private db: Db) {}
  @Get("classes/:id/report") summary(
    @Me() u: Actor,
    @Param("id") cid: string,
    @Query() q: unknown,
  ) {
    return report(this.db, u, cid, q);
  }
  @Post("classes/:id/sessions") create(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const data = parse(period, body);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      return tx.meeting.create({ data: { ...data, classId } });
    });
  }
  @Get("classes/:id/sessions") async sessions(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Query() q: unknown,
  ) {
    await access(this.db, u, classId);
    const where = { studentId: u.role === "student" ? u.id : undefined };
    const meetings = await this.db.meeting.findMany({
      where: { classId },
      include: {
        attendance: { where },
        leaves: { where, include: { student: { select: person } } },
      },
      orderBy: { startsAt: "desc" },
      ...parse(z.strictObject(page), q),
    });
    const leaves = await withFiles(
      this.db,
      "leave",
      meetings.flatMap((m) => m.leaves),
    );
    return meetings.map((m) => ({
      ...m,
      leaves: leaves.filter((l) => l.meetingId === m.id),
    }));
  }
  @Post("sessions/:id/attendance") attendance(
    @Me() u: Actor,
    @Param("id") meetingId: string,
    @Body() body: unknown,
  ) {
    const { records } = parse(
      z.strictObject({
        records: z
          .array(z.strictObject({ studentId: id, status: mark }))
          .min(1)
          .max(200),
      }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      const m = await session(tx, u, meetingId, true);
      const ids = records.map((r) => r.studentId);
      check(
        (await tx.enrollment.count({
          where: {
            classId: m.classId,
            studentId: { in: ids },
            status: "active",
          },
        })) === records.length,
      );
      const approved = await tx.leave.findMany({
        where: { meetingId, status: "approved" },
      });
      for (const { studentId, status } of records) {
        check(
          status === "excused" ||
            !approved.some((l) => l.studentId === studentId),
        );
        const key = { meetingId, studentId };
        await tx.attendance.upsert({
          where: { meetingId_studentId: key },
          create: { ...key, status },
          update: { status },
        });
      }
      return { count: records.length };
    });
  }
  @Post("sessions/:id/leave") leave(
    @Me() u: Actor,
    @Param("id") meetingId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "student");
    const { reason } = parse(z.strictObject({ reason: text }), body);
    return this.db.$transaction(async (tx) => {
      const m = await session(tx, u, meetingId);
      const key = { studentId: u.id, meetingId };
      const where = { meetingId_studentId: key };
      const old = await tx.leave.findUnique({ where });
      check(!old || old.status === "cancelled");
      const item = await tx.leave.upsert({
        where,
        create: { ...key, reason },
        update: { reason, status: "pending" },
      });
      const cls = await tx.class.findUniqueOrThrow({
        where: { id: m.classId },
      });
      await notify(
        tx,
        [cls.lecturerId],
        "leave:" + item.id + item.updatedAt.toISOString(),
        "Đơn xin nghỉ",
        "/class/attendance/" + m.classId,
      );
      return item;
    });
  }
  @Post("leave/:id") decide(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const { status } = parse(
      z.strictObject({ status: z.enum(["approved", "rejected", "cancelled"]) }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      const l = found(
        await tx.leave.findFirst({
          where: { id, studentId: status === "cancelled" ? u.id : undefined },
        }),
      );
      const m = await session(tx, u, l.meetingId, status !== "cancelled");
      check(
        await tx.enrollment.count({
          where: {
            classId: m.classId,
            studentId: l.studentId,
            status: "active",
          },
        }),
      );
      check(
        (
          await tx.leave.updateMany({
            where: { id, status: "pending" },
            data: { status },
          })
        ).count,
      );
      if (status === "approved") {
        const key = { meetingId: l.meetingId, studentId: l.studentId };
        const where = { meetingId_studentId: key };
        const mark = await tx.attendance.findUnique({ where });
        check(!mark || !["present", "late"].includes(mark.status));
        await tx.attendance.upsert({
          where,
          create: { ...key, status: "excused" },
          update: { status: "excused" },
        });
      }
      if (status !== "cancelled")
        await notify(
          tx,
          [l.studentId],
          "decision:" + id,
          "Đơn xin nghỉ đã xử lý",
          "/grades/attendance?classId=" + m.classId,
        );
      return { status };
    });
  }
}
