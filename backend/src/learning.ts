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
  // Serialize approvals with roll-call edits before either reads the other record.
  if (owner)
    await tx.$queryRaw`SELECT id FROM "Meeting" WHERE id = ${id} FOR UPDATE`;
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
      kind: true,
      releasedAt: true,
      targets: { select: { studentId: true } },
      submissions: {
        where: { withdrawnAt: null, studentId: gradeIds },
        orderBy: { createdAt: "desc" },
        select: {
          studentId: true,
          grades: {
            where: { state: { not: "draft" } },
            select: { state: true, score: true, createdAt: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
      attempts: {
        where: { studentId: gradeIds, finishedAt: { not: null } },
        orderBy: { number: "desc" },
        select: { studentId: true, score: true, finishedAt: true, id: true },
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
    const dates = new Map<string, Date>();
    const attempts = new Map<string, string>();
    const results = new Map<string, number | null>();
    for (const { studentId, grades } of task.submissions) {
      if (results.has(studentId)) continue;
      const published = grades[0]?.state === "published";
      results.set(studentId, published ? grades[0].score : null);
      if (published) dates.set(studentId, grades[0].createdAt);
    }
    for (const { studentId, score, finishedAt, id } of task.attempts) {
      if (results.has(studentId)) continue;
      results.set(studentId, task.released ? score : null);
      if (task.released && finishedAt) {
        dates.set(
          studentId,
          task.releasedAt && task.releasedAt > finishedAt
            ? task.releasedAt
            : finishedAt,
        );
        attempts.set(studentId, id);
      }
    }
    for (const [id, score] of results) {
      if (targets && !targets.has(id)) continue;
      submitted++;
      if (score !== null) distribution[score < 5 ? 0 : score < 8 ? 1 : 2]++;
    }
    return {
      id: task.id,
      title: task.title,
      kind: task.kind,
      targets,
      results,
      dates,
      attempts,
    };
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
    const grades = summaries.flatMap(
      ({ id, title, kind, targets, results, dates, attempts }) =>
        targets && !targets.has(s)
          ? []
          : [
              {
                id,
                title,
                kind,
                gradedAt: dates.get(s),
                attemptId: attempts.get(s),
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
  @Get("home") async home(@Me() u: Actor) {
    const now = new Date();
    const vietnam = new Date(now.getTime() + 7 * 3600000);
    const start = new Date(
      Date.UTC(
        vietnam.getUTCFullYear(),
        vietnam.getUTCMonth(),
        vietnam.getUTCDate(),
        -7,
      ),
    );
    const end = new Date(start.getTime() + 86400000);
    const owned = { ...scope(u), archived: false };
    const [classCount, meetings] = await Promise.all([
      this.db.class.count({ where: owned }),
      this.db.meeting.findMany({
        where: { class: owned, startsAt: { lt: end }, endsAt: { gt: start } },
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
        include: {
          class: {
            select: {
              id: true,
              name: true,
              room: true,
              lecturer: { select: { ...person, department: true } },
            },
          },
        },
      }),
    ]);
    if (u.role === "lecturer") {
      const [pending, active] = await Promise.all([
        this.db.leave.findMany({
          where: { status: "pending", meeting: { class: owned } },
          select: { studentId: true, meeting: { select: { classId: true } } },
        }),
        this.db.enrollment.findMany({
          where: { status: "active", class: owned },
          select: { classId: true, studentId: true },
        }),
      ]);
      const roster = new Set(active.map((r) => r.classId + ":" + r.studentId));
      const pendingLeaves = pending.filter((l) =>
        roster.has(l.meeting.classId + ":" + l.studentId),
      ).length;
      return { classCount, meetings, pendingLeaves };
    }
    const [announcement, assignment, progress] = await Promise.all([
      this.db.announcement.findFirst({
        where: { class: owned, publishAt: { lte: now } },
        orderBy: [{ publishAt: "desc" }, { id: "desc" }],
        include: {
          class: {
            select: { name: true, lecturer: { select: { fullName: true } } },
          },
          _count: { select: { comments: true } },
        },
      }),
      this.db.assignment.findFirst({
        where: {
          ...eligible(u),
          class: owned,
          dueAt: { gte: now },
          submissions: { none: { withdrawnAt: null, studentId: u.id } },
          attempts: { none: { studentId: u.id, finishedAt: { not: null } } },
        },
        orderBy: [{ dueAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          title: true,
          kind: true,
          dueAt: true,
          class: { select: { name: true } },
        },
      }),
      this.db.progress.findFirst({
        where: {
          studentId: u.id,
          completed: false,
          lesson: { publishAt: { lte: now }, chapter: { class: owned } },
        },
        orderBy: [{ updatedAt: "desc" }, { lessonId: "asc" }],
        select: {
          seconds: true,
          lesson: { select: { id: true, title: true, kind: true } },
        },
      }),
    ]);
    return { classCount, meetings, announcement, assignment, progress };
  }

  @Get("sessions/:id") async meeting(@Me() u: Actor, @Param("id") id: string) {
    return found(
      await this.db.meeting.findFirst({
        where: { id, class: scope(u) },
        include: {
          class: {
            select: {
              id: true,
              name: true,
              room: true,
              lecturer: { select: { ...person, department: true } },
            },
          },
        },
      }),
    );
  }

  @Get("grades/overview") async overview(@Me() u: Actor) {
    requireRole(u, "student");
    const classes = await this.db.class.findMany({
      where: scope(u),
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        semester: true,
        assignments: {
          where: eligible(u),
          select: {
            kind: true,
            released: true,
            submissions: {
              where: { withdrawnAt: null, studentId: u.id },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: {
                late: true,
                grades: {
                  where: { state: { not: "draft" } },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: { state: true, score: true },
                },
              },
            },
            attempts: {
              where: { studentId: u.id, finishedAt: { not: null } },
              orderBy: { number: "desc" },
              take: 1,
              select: { score: true },
            },
          },
        },
        chapters: {
          select: {
            lessons: {
              where: { publishAt: { lte: new Date() } },
              select: {
                progress: {
                  where: { studentId: u.id },
                  select: { completed: true },
                },
              },
            },
          },
        },
      },
    });
    return classes.map(({ assignments, chapters, ...cls }) => {
      let submitted = 0,
        late = 0,
        scored = 0,
        score = 0;
      for (const task of assignments) {
        const submission = task.submissions[0];
        const attempt = task.attempts[0];
        const grade = submission?.grades[0];
        if (submission || attempt) submitted++;
        // Quiz answers are cut off by the server. Delayed automatic finalization is not a late submission.
        if (submission?.late) late++;
        const points =
          task.kind === "quiz"
            ? task.released
              ? attempt?.score
              : null
            : grade?.state === "published"
              ? grade.score
              : null;
        if (points != null) {
          score += points;
          scored++;
        }
      }
      const lessons = chapters.flatMap((c) => c.lessons);
      return {
        ...cls,
        className: cls.name,
        average: scored ? score / scored : null,
        scored,
        submitted,
        late,
        onTime: submitted - late,
        totalAssignments: assignments.length,
        lessonsWatched: lessons.filter((l) => l.progress[0]?.completed).length,
        lessonsTotal: lessons.length,
      };
    });
  }
  @Get("grades/achievements") async achievements(@Me() u: Actor) {
    requireRole(u, "student");
    const studentId = u.id;
    const [attended, onTime, quizzes, courses] = await Promise.all([
      this.db.attendance.findMany({
        where: { studentId, status: "present", meeting: { class: scope(u) } },
        select: { meeting: { select: { startsAt: true } } },
        orderBy: { meeting: { startsAt: "asc" } },
      }),
      this.db.assignment.findMany({
        where: {
          AND: [
            eligible(u),
            {
              OR: [
                {
                  submissions: {
                    some: { studentId, late: false, withdrawnAt: null },
                  },
                },
                {
                  attempts: { some: { studentId, finishedAt: { not: null } } },
                },
              ],
            },
          ],
        },
        select: {
          submissions: {
            where: { studentId, late: false, withdrawnAt: null },
            orderBy: { createdAt: "asc" },
            take: 1,
            select: { createdAt: true },
          },
          attempts: {
            where: { studentId, finishedAt: { not: null } },
            orderBy: { number: "asc" },
            take: 1,
            select: { finishedAt: true },
          },
        },
      }),
      this.db.attempt.findMany({
        where: {
          studentId,
          finishedAt: { not: null },
          score: { gte: 8 },
          assignment: { ...eligible(u), released: true },
        },
        select: {
          score: true,
          finishedAt: true,
          assignment: { select: { title: true, releasedAt: true } },
        },
      }),
      this.db.class.findMany({
        where: scope(u),
        select: {
          chapters: {
            select: {
              lessons: {
                where: { publishAt: { lte: new Date() } },
                select: {
                  progress: {
                    where: { studentId, completed: true },
                    select: { completedAt: true },
                  },
                },
              },
            },
          },
        },
      }),
    ]);
    const ordered = (dates: Date[]) =>
      dates.sort((a, b) => a.getTime() - b.getTime());
    const dates = ordered(
      onTime.map(
        (a) => a.submissions[0]?.createdAt ?? a.attempts[0].finishedAt!,
      ),
    );
    const quiz = quizzes
      .map((q) => ({
        title: q.assignment.title,
        score: q.score,
        date:
          q.assignment.releasedAt && q.assignment.releasedAt > q.finishedAt!
            ? q.assignment.releasedAt
            : q.finishedAt!,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
    const lessons = courses.map((c) => c.chapters.flatMap((ch) => ch.lessons));
    const completed = lessons.filter(
      (group) => group.length && group.every((l) => l.progress.length),
    );
    const times = ordered(
      lessons
        .flat()
        .flatMap((l) =>
          l.progress[0]?.completedAt ? [l.progress[0].completedAt] : [],
        ),
    );
    let previous = 0,
      run = 0,
      streak: Date | undefined;
    for (const time of times) {
      const day = Math.floor((time.getTime() + 7 * 3600000) / 86400000);
      if (day === previous) continue;
      run = day === previous + 1 ? run + 1 : 1;
      previous = day;
      if (run === 7) {
        streak = time;
        break;
      }
    }
    const finished = ordered(
      completed.flatMap((group) =>
        group.every((l) => l.progress[0].completedAt)
          ? [ordered(group.map((l) => l.progress[0].completedAt!)).at(-1)!]
          : [],
      ),
    )[0];
    return {
      firstLesson: lessons.flat().some((l) => l.progress.length > 0),
      present: attended.length,
      badges: [
        {
          id: "b1",
          earned: attended.length >= 5,
          date: attended[4]?.meeting.startsAt,
        },
        { id: "b2", earned: dates.length >= 5, date: dates[4] },
        { id: "b3", earned: !!quiz, ...quiz },
        {
          id: "b4",
          earned: attended.length >= 20,
          date: attended[19]?.meeting.startsAt,
        },
        { id: "b5", earned: !!streak, date: streak },
        { id: "b6", earned: !!completed.length, date: finished },
      ],
    };
  }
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
    const data = parse(
      period.safeExtend({
        agenda: text.optional(),
        meetingUrl: z
          .string()
          .trim()
          .max(256)
          .regex(/^https:\/\/meet\.google\.com\/[a-z0-9-]+$/i)
          .optional(),
      }),
      body,
    );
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
    const { month, meetingId, ...paging } = parse(
      z.strictObject({
        ...page,
        meetingId: id.optional(),
        month: z
          .string()
          .regex(/^20\d\d-(0[1-9]|1[0-2])$/)
          .optional(),
      }),
      q,
    );
    let startsAt;
    if (month) {
      requireRole(u, "student");
      const gte = new Date(month + "-01T00:00:00+07:00");
      const [year, number] = month.split("-").map(Number);
      startsAt = { gte, lt: new Date(Date.UTC(year, number, 1, -7)) };
    }
    const where = { studentId: u.role === "student" ? u.id : undefined };
    const meetings = await this.db.meeting.findMany({
      where: { id: meetingId, classId, startsAt },
      include: {
        attendance: { where },
        leaves: {
          where: {
            ...where,
            status:
              u.role === "student"
                ? undefined
                : { notIn: ["draft", "cancelled"] },
          },
          orderBy: { updatedAt: "desc" },
          include: { student: { select: person } },
        },
      },
      orderBy: [{ startsAt: "desc" }, { id: "asc" }],
      ...(month ? {} : paging),
    });
    const leaves = await withFiles(
      this.db,
      "leave",
      meetings.flatMap((m) => m.leaves),
    );
    const materials = await withFiles(this.db, "meeting", meetings);
    return materials.map((m) => ({
      ...m,
      leaves: leaves.filter((l) => l.meetingId === m.id),
    }));
  }
  @Get("classes/:id/attendance-history") async history(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Query() q: unknown,
  ) {
    await access(this.db, u, classId, false, true);
    const { month } = parse(
      z.strictObject({ month: z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/) }),
      q,
    );
    const [year, number] = month.split("-").map(Number);
    const startsAt = {
      gte: new Date(month + "-01T00:00:00+07:00"),
      lt: new Date(Date.UTC(year, number, 1, -7)),
    };
    const meetings = await this.db.meeting.findMany({
      where: { classId, startsAt, attendance: { some: {} } },
      select: { id: true, startsAt: true, endsAt: true, title: true },
      orderBy: { startsAt: "desc" },
    });
    const marks = await this.db.attendance.groupBy({
      by: ["meetingId", "status"],
      where: { meetingId: { in: meetings.map((m) => m.id) } },
      _count: true,
    });
    return meetings.map((m) => {
      const counts = { present: 0, late: 0, absent: 0, excused: 0 };
      for (const row of marks.filter((r) => r.meetingId === m.id)) {
        counts[mark.parse(row.status)] = row._count;
      }
      return { ...m, ...counts };
    });
  }

  @Get("leave-requests") async leaveRequests(
    @Me() u: Actor,
    @Query() q: unknown,
  ) {
    requireRole(u, "lecturer");
    const { classId, processed, ...paging } = parse(
      z.strictObject({
        ...page,
        classId: id.optional(),
        processed: z.enum(["true", "false"]).optional(),
      }),
      q,
    );
    if (classId) await access(this.db, u, classId, false, true);
    const classes = await this.db.class.findMany({
      where: {
        lecturerId: u.id,
        id: classId,
        archived: classId ? undefined : false,
      },
      select: {
        id: true,
        enrollments: {
          where: { status: "active" },
          select: { studentId: true },
        },
      },
    });
    const OR = classes.map((c) => ({
      meeting: { classId: c.id },
      studentId: { in: c.enrollments.map((m) => m.studentId) },
    }));
    const done = { in: ["approved", "rejected"] };
    const [pendingCount, processedCount, rows] = await Promise.all([
      this.db.leave.count({ where: { OR, status: "pending" } }),
      this.db.leave.count({ where: { OR, status: done } }),
      this.db.leave.findMany({
        where: { OR, status: processed === "true" ? done : "pending" },
        ...paging,
        include: {
          student: { select: person },
          meeting: {
            select: {
              startsAt: true,
              class: { select: { id: true, name: true, archived: true } },
            },
          },
        },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      }),
    ]);
    return {
      pendingCount,
      processedCount,
      rows: await withFiles(this.db, "leave", rows),
    };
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
    const input = parse(
      z.union([
        z.strictObject({
          draft: z.literal(true),
          reason: z.string().trim().max(10000),
        }),
        z.strictObject({ reason: text, draftId: id.optional() }),
      ]),
      body,
    );
    return this.db.$transaction(async (tx) => {
      const m = await session(tx, u, meetingId);
      const key = { studentId: u.id, meetingId };
      const old = await tx.leave.findFirst({
        where: { ...key, status: { in: ["draft", "pending", "approved"] } },
      });
      check(!old || old.status === "draft", "Buổi học này đã có đơn xin nghỉ.");
      if ("draft" in input) {
        return (
          old ??
          tx.leave.create({
            data: { ...key, reason: input.reason, status: "draft" },
          })
        );
      }
      check(
        input.draftId === old?.id,
        "Bản nháp đã thay đổi. Vui lòng tải lại.",
      );
      const data = {
        reason: input.reason,
        status: "pending",
        submittedAt: new Date(),
      };
      const item = old
        ? await tx.leave.update({ where: { id: old.id }, data })
        : await tx.leave.create({ data: { ...key, ...data } });
      const cls = await tx.class.findUniqueOrThrow({
        where: { id: m.classId },
      });
      await notify(
        tx,
        [cls.lecturerId],
        "leave:" + item.id + item.updatedAt.toISOString(),
        "Đơn xin nghỉ",
        "/class/leave-approvals?classId=" + m.classId,
      );
      return item;
    });
  }
  @Post("leave/:id") decide(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const { status, feedback } = parse(
      z
        .strictObject({
          status: z.enum(["approved", "rejected", "cancelled"]),
          feedback: text.optional(),
        })
        .refine((input) => input.status === "rejected" || !input.feedback),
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
            data: { status, feedback },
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
