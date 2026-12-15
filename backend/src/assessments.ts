import {
  Controller,
  Body,
  Get,
  Post,
  Patch,
  Param,
  Query,
  BadRequestException,
} from "@nestjs/common";
import { Prisma, Assignment, Attempt } from "@prisma/client";
import { z } from "zod";
import {
  Db,
  withFiles,
  Tx,
  Actor,
  check,
  found,
  parse,
  requireRole,
  name,
  text,
  id,
  date,
  page,
} from "./core";
import { access, person, scope } from "./classes";
import { Me } from "./auth";
import { notify } from "./content";

const criterion = z
  .strictObject({
    title: name,
    maximum: z.number().int().min(1).max(10),
    earned: z.number().min(0).max(10),
  })
  .refine((c) => c.earned <= c.maximum);
const rubric = z
  .array(criterion)
  .min(1)
  .max(10)
  .refine(
    (rows) =>
      rows.reduce((n, c) => n + c.maximum, 0) === 10 &&
      new Set(rows.map((c) => c.title)).size === rows.length,
  );
const question = z
  .strictObject({
    prompt: name,
    type: z.enum(["single", "multiple", "short"]),
    options: z.array(name).max(10),
    key: z.array(name).min(1).max(10),
    explanation: z.string().max(500).default(""),
  })
  .refine((q) =>
    q.type === "short"
      ? q.options.length === 0
      : q.options.length >= 2 &&
        new Set(q.options).size === q.options.length &&
        new Set(q.key).size === q.key.length &&
        q.key.every((k) => q.options.includes(k)) &&
        (q.type === "multiple" || q.key.length === 1),
  );
const questions = z.array(question).max(100);
type Questions = z.infer<typeof questions>;
const definition = z
  .strictObject({
    title: name,
    instructions: text,
    kind: z.enum(["essay", "quiz"]),
    opensAt: date,
    dueAt: date,
    late: z.boolean().default(false),
    resubmit: z.boolean().default(false),
    published: z.boolean().default(false),
    duration: z.number().int().min(1).max(240).default(30),
    attemptsAllowed: z.number().int().min(1).max(10).default(1),
    released: z.boolean().default(false),
    showKeys: z.boolean().default(false),
    questions: questions.default([]),
    targetIds: z.array(id).max(500).default([]),
  })
  .refine(
    (v) => v.opensAt < v.dueAt && (v.kind === "quiz") === !!v.questions.length,
  );
const answers = z
  .array(
    z
      .array(
        z
          .string()
          .max(160)
          .refine((v) => !!v.trim()),
      )
      .max(10),
  )
  .max(100);
const answerData = z.strictObject({ answers });
type Answers = z.infer<typeof answers>;
const normal = (s: string) => s.normalize("NFC").trim().toLowerCase();
export function score(qs: Questions, values: Answers) {
  if (values.length !== qs.length) throw new BadRequestException();
  const points = qs.map((q, i) => {
    const a = values[i];
    if (
      new Set(a).size !== a.length ||
      (q.type !== "multiple" && a.length > 1) ||
      (q.type !== "short" && a.some((s) => !q.options.includes(s)))
    )
      throw new BadRequestException();
    return q.type === "short"
      ? !!a.length && q.key.map(normal).includes(normal(a[0]))
      : a.length === q.key.length && a.every((s) => q.key.includes(s));
  });
  return Math.round((points.filter(Boolean).length * 1000) / qs.length) / 100;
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
async function assignment(tx: Tx, u: Actor, id: string, kind?: string) {
  const a = found(
    await tx.assignment.findFirst({ where: { id, kind, ...eligible(u) } }),
  );
  await access(tx, u, a.classId, true);
  return found(
    await tx.assignment.findFirst({ where: { id, kind, ...eligible(u) } }),
  );
}
function view(a: Assignment) {
  const { questions, ...safe } = a;
  return { ...safe, count: Array.isArray(questions) ? questions.length : 0 };
}
function showAttempt(at: Attempt, a: Assignment, teacher = false) {
  const done = !!at.finishedAt;
  const reveal = teacher || (done && a.released);
  const snapshot = parse(questions, at.snapshot);
  return {
    id: at.id,
    title: a.title,
    startedAt: at.startedAt,
    attemptsAllowed: a.attemptsAllowed,
    duration: a.duration,
    number: at.number,
    serverTime: new Date(),
    expiresAt: at.expiresAt,
    finishedAt: at.finishedAt,
    answers: at.answers,
    score: reveal ? at.score : null,
    questions: snapshot.map((q) =>
      teacher ||
      (reveal &&
        a.showKeys &&
        (a.dueAt <= new Date() || at.number >= a.attemptsAllowed))
        ? q
        : { prompt: q.prompt, options: q.options, type: q.type },
    ),
  };
}
export async function finish(tx: Tx, at: Attempt) {
  if (at.finishedAt) return at;
  return tx.attempt.update({
    where: { id: at.id },
    data: {
      finishedAt: new Date(),
      score: score(parse(questions, at.snapshot), parse(answers, at.answers)),
    },
  });
}
@Controller()
export class Assessments {
  constructor(private db: Db) {}
  @Post("classes/:id/assignments") create(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { targetIds, ...data } = parse(definition, body);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      if (targetIds.length)
        check(
          (await tx.enrollment.count({
            where: { classId, studentId: { in: targetIds }, status: "active" },
          })) === targetIds.length,
        );
      return view(
        await tx.assignment.create({
          data: {
            ...data,
            classId,
            targets: { create: targetIds.map((studentId) => ({ studentId })) },
          },
        }),
      );
    });
  }
  @Get(["assignments", "classes/:id/assignments"]) async list(
    @Me() u: Actor,
    @Param("id") classId: string | undefined,
    @Query() query: unknown,
  ) {
    if (classId) await access(this.db, u, classId);
    const student = u.role === "student";
    const rows = await this.db.assignment.findMany({
      where: { ...eligible(u), classId },
      include: {
        class: { select: { name: true } },
        submissions: {
          where: { studentId: u.id },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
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
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...parse(z.strictObject(page), query),
    });
    const now = new Date();
    return rows.map(({ class: cls, submissions, attempts, ...work }) => {
      const publishedScore =
        student && work.kind === "essay"
          ? submissions[0]?.grades[0]?.state === "published"
            ? submissions[0].grades[0].score
            : null
          : student && work.released
            ? (attempts[0]?.score ?? null)
            : null;
      let status;
      if (student) {
        if (publishedScore !== null) status = "graded";
        else if (
          work.kind === "essay" &&
          submissions[0]?.grades[0]?.state === "returned"
        )
          status = "returned";
        else if (submissions.length || attempts.length) status = "submitted";
        else status = work.dueAt < now ? "overdue" : "todo";
      }
      return {
        ...view(work),
        className: cls.name,
        status,
        score: student ? publishedScore : undefined,
      };
    });
  }
  @Get("grading-queue") async queue(@Me() u: Actor, @Query() query: unknown) {
    requireRole(u, "lecturer");
    const { classId, sort, skip, take } = parse(
      z.strictObject({
        ...page,
        classId: id.optional(),
        sort: z.enum(["deadline", "submitted"]).default("deadline"),
      }),
      query,
    );
    if (classId) await access(this.db, u, classId, false, true);
    const assignments = await this.db.assignment.findMany({
      where: {
        kind: "essay",
        published: true,
        classId,
        class: { lecturerId: u.id, archived: false },
      },
      select: {
        id: true,
        title: true,
        dueAt: true,
        class: { select: { id: true, name: true } },
        submissions: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: {
            id: true,
            createdAt: true,
            late: true,
            student: { select: { ...person, studentCode: true } },
            _count: { select: { grades: true } },
          },
        },
      },
    });
    const scopedClassIds = [...new Set(assignments.map((a) => a.class.id))];
    const enrollments = await this.db.enrollment.findMany({
      where: { classId: { in: scopedClassIds }, status: "active" },
      select: { classId: true, studentId: true },
    });
    const active = new Set(
      enrollments.map((e) => e.classId + ":" + e.studentId),
    );
    const rows = assignments.flatMap(({ submissions, ...work }) => {
      const seen = new Set<string>();
      return submissions.flatMap(({ _count, student, ...entry }) => {
        if (seen.has(student.id)) return [];
        seen.add(student.id);
        if (_count.grades || !active.has(work.class.id + ":" + student.id))
          return [];
        return [{ ...entry, student, work }];
      });
    });
    rows.sort((a, b) => {
      const order =
        sort === "submitted"
          ? b.createdAt.getTime() - a.createdAt.getTime()
          : a.work.dueAt.getTime() - b.work.dueAt.getTime();
      return order || a.id.localeCompare(b.id);
    });
    return { total: rows.length, rows: rows.slice(skip, skip + take) };
  }
  @Get("assignments/:id") async detail(
    @Me() u: Actor,
    @Param("id") id: string,
  ) {
    const a = found(
      await this.db.assignment.findFirst({
        where: { id, ...eligible(u) },
        include: {
          class: { select: { name: true, lecturer: { select: person } } },
        },
      }),
    );
    const teacher = u.role === "lecturer";
    const where = { assignmentId: id, studentId: teacher ? undefined : u.id };
    const submissions = await this.db.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        student: { select: person },
        grades: {
          where: teacher ? {} : { state: { not: "draft" } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
    const attempts = await this.db.attempt.findMany({
      where,
      orderBy: { number: "desc" },
      include: { student: { select: person } },
    });
    return {
      ...view(a),
      serverTime: new Date(),
      analysis:
        teacher && a.kind === "quiz"
          ? parse(questions, a.questions).map((q, i) => {
              const completed = attempts.filter((t) => t.finishedAt);
              return {
                prompt: q.prompt,
                finished: completed.length,
                correct: completed.filter(
                  (t) => score([q], [(t.answers as Answers)[i]]) === 10,
                ).length,
              };
            })
          : undefined,
      submissions: await withFiles(this.db, "submission", submissions),
      submittedCount: new Set(submissions.map((s) => s.studentId)).size,
      attempts: attempts.map((t) => ({
        ...showAttempt(t, a, teacher),
        student: t.student,
      })),
    };
  }
  @Post("assignments/:id/publish") publish(
    @Me() u: Actor,
    @Param("id") id: string,
  ) {
    requireRole(u, "lecturer");
    return this.db.$transaction(async (tx) => {
      const a = await assignment(tx, u, id);
      check(!a.published && a.dueAt > new Date());
      return view(
        await tx.assignment.update({
          where: { id },
          data: { published: true },
        }),
      );
    });
  }
  @Post("assignments/:id/submissions") submit(
    @Me() u: Actor,
    @Param("id") assignmentId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "student");
    const input = parse(
      z.strictObject({
        requestId: name,
        content: text,
        link: z
          .url({ protocol: /^https$/ })
          .max(2048)
          .optional(),
      }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      const a = await assignment(tx, u, assignmentId, "essay");
      const where = { assignmentId, studentId: u.id };
      const same = await tx.submission.findFirst({
        where: { ...where, requestId: input.requestId },
      });
      if (same) {
        check(
          same.content === input.content && same.link === (input.link ?? null),
        );
        return same;
      }
      const now = new Date();
      check(
        a.opensAt <= now && (a.late || a.dueAt >= now),
        "Ngoài thời gian nộp bài",
      );
      const last = await tx.submission.findFirst({
        where,
        orderBy: { createdAt: "desc" },
        include: { grades: { orderBy: { createdAt: "desc" }, take: 1 } },
      });
      check(
        !last || a.resubmit || last.grades[0]?.state === "returned",
        "Đã nộp bài",
      );
      return tx.submission.create({
        data: { ...where, ...input, late: now > a.dueAt },
      });
    });
  }
  @Post("submissions/:id/grade") grade(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const data = parse(
      z
        .strictObject({
          score: z.number().min(0).max(10).optional(),
          rubric: rubric.optional(),
          feedback: z.string().trim().max(2000),
        })
        .refine((v) => (v.score === undefined) === !!v.rubric),
      body,
    );
    const criteria = data.rubric;
    const grade = criteria
      ? {
          score:
            Math.round(criteria.reduce((n, c) => n + c.earned, 0) * 100) / 100,
          feedback: [
            ...criteria.map(
              (c) => c.title + " · " + c.earned + "/" + c.maximum,
            ),
            data.feedback,
          ].join("\n"),
        }
      : { score: data.score!, feedback: data.feedback };
    return this.gradeRevision(u, id, "draft", grade);
  }
  @Post("submissions/:id/release") release(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const { redo } = parse(
      z.strictObject({ redo: z.boolean().default(false) }),
      body,
    );
    return this.gradeRevision(u, id, redo ? "returned" : "published");
  }
  private gradeRevision(
    u: Actor,
    submissionId: string,
    state: string,
    data?: { score: number; feedback: string },
  ) {
    requireRole(u, "lecturer");
    return this.db.$transaction(async (tx) => {
      const s = found(
        await tx.submission.findUnique({ where: { id: submissionId } }),
      );
      const a = await assignment(tx, u, s.assignmentId, "essay");
      const latest = await tx.submission.findFirst({
        where: { assignmentId: a.id, studentId: s.studentId },
        orderBy: { createdAt: "desc" },
      });
      check(latest?.id === submissionId);
      const old = await tx.grade.findFirst({
        where: { submissionId },
        orderBy: { createdAt: "desc" },
      });
      if (!data) check(old?.state === "draft");
      const g = await tx.grade.create({
        data: {
          submissionId,
          authorId: u.id,
          state,
          score: data?.score ?? old!.score,
          feedback: data?.feedback ?? old!.feedback,
        },
      });
      if (!data)
        await notify(
          tx,
          [s.studentId],
          "grade:" + g.id,
          "Cập nhật bài làm",
          "/assignments/essay/" + a.id,
        );
      return g;
    });
  }
  @Post("question-bank") add(@Me() u: Actor, @Body() body: unknown) {
    requireRole(u, "lecturer");
    return this.db.bankItem.create({
      data: { ownerId: u.id, data: parse(question, body) },
    });
  }
  @Get("question-bank") bank(@Me() u: Actor, @Query() q: unknown) {
    requireRole(u, "lecturer");
    return this.db.bankItem.findMany({
      where: { ownerId: u.id },
      orderBy: { id: "asc" },
      ...parse(z.strictObject(page), q),
    });
  }
  @Post("assignments/:id/attempts") start(
    @Me() u: Actor,
    @Param("id") assignmentId: string,
  ) {
    requireRole(u, "student");
    return this.db.$transaction(async (tx) => {
      const a = await assignment(tx, u, assignmentId, "quiz");
      const where = { studentId: u.id, assignmentId };
      const prev = await tx.attempt.findFirst({
        where,
        orderBy: { number: "desc" },
      });
      const startedAt = new Date();
      if (prev && !prev.finishedAt)
        return showAttempt(
          prev.expiresAt <= startedAt ? await finish(tx, prev) : prev,
          a,
        );
      const number = (prev?.number ?? 0) + 1;
      check(
        number <= a.attemptsAllowed &&
          a.opensAt <= startedAt &&
          a.dueAt > startedAt,
        "Đã hết lượt hoặc ngoài thời gian làm bài",
      );
      const expiresAt = new Date(
        Math.min(a.dueAt.getTime(), startedAt.getTime() + a.duration * 60000),
      );
      const snapshot = parse(questions, a.questions);
      return showAttempt(
        await tx.attempt.create({
          data: {
            ...where,
            number,
            startedAt,
            expiresAt,
            snapshot,
            answers: snapshot.map(() => []),
          },
        }),
        a,
      );
    });
  }
  @Get("attempts/:id") read(@Me() u: Actor, @Param("id") id: string) {
    return this.attempt(u, id, "read");
  }
  @Patch("attempts/:id") answer(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.attempt(u, id, "save", parse(answerData, body).answers);
  }
  @Post("attempts/:id/submit") end(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.attempt(
      u,
      id,
      "submit",
      parse(answerData.partial(), body ?? {}).answers,
    );
  }
  private attempt(u: Actor, id: string, action: string, values?: Answers) {
    requireRole(u, "student");
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Attempt" WHERE id=${id} FOR UPDATE`;
      let at = found(
        await tx.attempt.findFirst({
          where: { id, studentId: u.id, assignment: eligible(u) },
          include: { assignment: true },
        }),
      );
      const a = at.assignment;
      if (action !== "read")
        check(
          !(await tx.class.count({ where: { id: a.classId, archived: true } })),
        );
      if (
        values &&
        (action === "save" || (!at.finishedAt && new Date() < at.expiresAt))
      ) {
        check(!at.finishedAt && new Date() < at.expiresAt);
        score(parse(questions, at.snapshot), values);
        at = await tx.attempt.update({
          where: { id },
          data: { answers: values },
          include: { assignment: true },
        });
      }
      return showAttempt(
        action === "submit" || at.expiresAt <= new Date()
          ? await finish(tx, at)
          : at,
        a,
      );
    });
  }
  @Post("assignments/:id/release") results(
    @Me() u: Actor,
    @Param("id") id: string,
  ) {
    requireRole(u, "lecturer");
    return this.db.$transaction(async (tx) => {
      await assignment(tx, u, id, "quiz");
      return view(
        await tx.assignment.update({ where: { id }, data: { released: true } }),
      );
    });
  }
}
