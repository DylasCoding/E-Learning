import { randomUUID } from "node:crypto";
import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
} from "@nestjs/common";
import { z } from "zod";
import { access, eligible, person, scope } from "./classes";
import { Me } from "./auth";
import {
  Actor,
  Db,
  Tx,
  check,
  id,
  found,
  name,
  text,
  parse,
  requireRole,
  page,
  date,
} from "./core";

const lessonOrder = [
  { chapter: { position: "asc" } },
  { chapter: { title: "asc" } },
  { order: "asc" },
  { id: "asc" },
] satisfies import("@prisma/client").Prisma.LessonOrderByWithRelationInput[];

const announcement = z.strictObject({
  title: name,
  content: text,
  pinned: z.boolean().default(false),
  reminder: text.optional(),
  recipientIds: z.array(id).min(1).max(1000).optional(),
  commentsDisabled: z.boolean().default(false),
  fileId: id.optional(),
  publishAt: date.optional(),
});
const lesson = z.strictObject({
  assignmentId: id.nullable().optional(),
  title: name,
  chapter: name,
  order: z.number().int().min(1).max(9999),
  kind: z.enum(["reading", "pdf", "video"]),
  content: text,
  publishAt: date.nullable().optional(),
});
const seconds = z.number().int().min(0).max(86400);
const note = z.strictObject({ seconds, content: text.max(1000) });
const visible = (u: Actor) =>
  u.role === "lecturer" ? {} : { publishAt: { lte: new Date() } };
export const visiblePost = (u: Actor) =>
  u.role === "lecturer"
    ? {}
    : {
        publishAt: { lte: new Date() },
        OR: [
          { recipientIds: { isEmpty: true } },
          { recipientIds: { has: u.id } },
        ],
      };

export async function notify(
  tx: Tx,
  userIds: string[],
  event: string,
  title: string,
  path: string,
) {
  if (userIds.length)
    await tx.notification.createMany({
      data: userIds.map((userId) => ({ userId, event, title, path })),
      skipDuplicates: true,
    });
}
export async function notifyClass(
  tx: Tx,
  classId: string,
  event: string,
  title: string,
  path: string,
  recipientIds?: string[],
) {
  const members = await tx.enrollment.findMany({
    where: {
      classId,
      status: "active",
      studentId: recipientIds?.length ? { in: recipientIds } : undefined,
    },
    select: { studentId: true },
  });
  await notify(
    tx,
    members.map((m) => m.studentId),
    event,
    title,
    path,
  );
}
export async function loadLesson(tx: Tx, u: Actor, id: string, write = false) {
  const l = found(
    await tx.lesson.findFirst({
      where: { id, ...visible(u), chapter: { class: scope(u) } },
      include: { chapter: true },
    }),
  );
  if (write) await access(tx, u, l.chapter.classId, true);
  return l;
}
async function findChapter(tx: Tx, classId: string, chapter: string) {
  const last = await tx.chapter.aggregate({
    where: { classId },
    _max: { position: true },
  });
  const parent = await tx.chapter.upsert({
    where: { classId_title: { classId, title: chapter } },
    create: {
      classId,
      title: chapter,
      position: (last._max.position ?? 0) + 1,
    },
    update: {},
  });
  return parent;
}
@Controller()
export class Content {
  constructor(private db: Db) {}
  @Get("classes/:id/announcements") async board(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Query() q: unknown,
  ) {
    await access(this.db, u, classId);
    return this.db.announcement.findMany({
      where: { classId, ...visiblePost(u) },
      omit: { recipientIds: u.role === "student" },
      include: {
        _count: {
          select: {
            comments: true,
            reads: u.role === "lecturer" && {
              where: {
                student: {
                  memberships: { some: { classId, status: "active" } },
                },
              },
            },
          },
        },
      },
      orderBy: [{ pinned: "desc" }, { publishAt: "desc" }, { id: "asc" }],
      ...parse(z.strictObject(page), q),
    });
  }
  @Post("classes/:id/announcements") post(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { fileId, ...input } = parse(announcement, body);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      if (input.recipientIds) {
        check(
          (await tx.enrollment.count({
            where: {
              classId,
              status: "active",
              studentId: { in: input.recipientIds },
            },
          })) === input.recipientIds.length,
          "Vui lòng kiểm tra lại người nhận.",
        );
      }
      const publishAt = input.publishAt ?? new Date();
      if (input.publishAt)
        check(publishAt > new Date(), "Giờ đăng phải ở tương lai.");
      const a = await tx.announcement.create({
        data: {
          ...input,
          publishAt,
          classId,
          notified: publishAt <= new Date(),
        },
      });
      if (fileId) {
        check(
          (
            await tx.attachment.updateMany({
              where: {
                id: fileId,
                ownerId: u.id,
                resourceId: classId,
                kind: "announcementDraft",
                status: "ready",
              },
              data: { resourceId: a.id, kind: "announcement" },
            })
          ).count === 1,
          "Vui lòng chọn lại tệp đính kèm.",
        );
      }
      if (a.notified)
        await notifyClass(
          tx,
          classId,
          "announcement:" + a.id,
          a.title,
          "/class/announcement/" + a.id,
          a.recipientIds,
        );
      return a;
    });
  }
  @Get("announcements/:id") async detail(
    @Me() u: Actor,
    @Param("id") id: string,
  ) {
    const post = found(
      await this.db.announcement.findFirst({
        where: { id, class: scope(u), ...visiblePost(u) },
        omit: { recipientIds: u.role === "student" },
        include: {
          class: { select: { name: true, lecturer: { select: person } } },
          comments: {
            include: { author: { select: person } },
            orderBy: { createdAt: "asc" },
            take: 100,
          },
        },
      }),
    );
    if (u.role === "student") {
      await this.db.announcementRead.createMany({
        data: [{ announcementId: id, studentId: u.id }],
        skipDuplicates: true,
      });
    }
    return post;
  }
  @Post("announcements/:id/comments") comment(
    @Me() u: Actor,
    @Param("id") announcementId: string,
    @Body() body: unknown,
  ) {
    const data = parse(z.strictObject({ content: text }), body);
    return this.db.$transaction(async (tx) => {
      const a = found(
        await tx.announcement.findFirst({
          where: { id: announcementId, class: scope(u), ...visiblePost(u) },
        }),
      );
      await access(tx, u, a.classId, true);
      check(!a.commentsDisabled, "Thông báo đã tắt bình luận.");
      return tx.comment.create({
        data: { ...data, announcementId, authorId: u.id },
      });
    });
  }
  @Get("classes/:id/materials") async materials(
    @Me() u: Actor,
    @Param("id") classId: string,
  ) {
    await access(this.db, u, classId);
    const lessons = await this.db.lesson.findMany({
      where: { chapter: { classId, class: scope(u) }, ...visible(u) },
      select: { id: true, title: true, chapter: { select: { title: true } } },
    });
    const byId = new Map(lessons.map((item) => [item.id, item]));
    const materials = await this.db.attachment.findMany({
      where: {
        kind: "lesson",
        resourceId: { in: lessons.map((item) => item.id) },
        status: "ready",
        mime: { in: ["application/pdf", "image/jpeg", "image/png"] },
      },
      select: {
        id: true,
        resourceId: true,
        mime: true,
        size: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return materials.map(({ resourceId, ...file }) => ({
      ...file,
      lesson: byId.get(resourceId),
    }));
  }
  @Post("classes/:id/chapters")
  async addChapter(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { title } = parse(z.strictObject({ title: name }), body);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const last = await tx.chapter.aggregate({
        where: { classId },
        _max: { position: true },
      });
      return tx.chapter.create({
        data: { classId, title, position: (last._max.position ?? 0) + 1 },
      });
    });
  }

  @Patch("classes/:id/lesson-order")
  async reorder(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { kind, source, target } = parse(
      z.strictObject({
        kind: z.enum(["chapter", "lesson"]),
        source: id,
        target: id,
      }),
      body,
    );
    check(source !== target);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const chapters = await tx.chapter.findMany({
        where: { classId },
        orderBy: [{ position: "asc" }, { title: "asc" }],
        select: {
          id: true,
          lessons: {
            select: { id: true },
            orderBy: [{ order: "asc" }, { id: "asc" }],
          },
        },
      });
      function move<T extends { id: string }>(rows: T[]) {
        const from = rows.findIndex((r) => r.id === source);
        const to = rows.findIndex((r) => r.id === target);
        check(from >= 0 && to >= 0, "Vị trí không còn hợp lệ");
        rows.splice(to, 0, rows.splice(from, 1)[0]);
      }
      if (kind === "chapter") {
        move(chapters);
        const ids = chapters.map((c) => c.id);
        await tx.$executeRaw`UPDATE "Chapter" c SET position = o.n::int
          FROM unnest(${ids}::text[]) WITH ORDINALITY AS o(id,n)
          WHERE c.id = o.id AND c."classId" = ${classId} AND c.position <> o.n`;
      } else {
        const parent = found(
          chapters.find((ch) => ch.lessons.some((l) => l.id === source)),
        );
        move(parent.lessons);
      }
      // Keep course-wide numbering contiguous when chapters change places.
      const ids = chapters.flatMap((ch) => ch.lessons.map((l) => l.id));
      if (ids.length)
        await tx.$executeRaw`UPDATE "Lesson" l SET "order" = o.n::int, "updatedAt" = NOW()
        FROM unnest(${ids}::text[]) WITH ORDINALITY AS o(id,n)
        WHERE l.id = o.id AND l."order" <> o.n`;
      return { updated: true };
    });
  }

  @Get("classes/:id/lessons") async lessons(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Query() q: unknown,
  ) {
    await access(this.db, u, classId);
    const { outline, preview, ...pagination } = parse(
      z.strictObject({
        ...page,
        outline: z.literal("true").optional(),
        preview: id.optional(),
      }),
      q,
    );
    if (preview) requireRole(u, "lecturer");
    if (outline && u.role === "lecturer") {
      const filter = preview
        ? { OR: [{ id: preview }, { publishAt: { lte: new Date() } }] }
        : {};
      const [chapters, rows] = await this.db.$transaction(
        [
          this.db.chapter.findMany({
            where: { classId, class: scope(u) },
            orderBy: [{ position: "asc" }, { title: "asc" }],
            select: {
              id: true,
              title: true,
              _count: { select: { lessons: { where: filter } } },
            },
          }),
          this.db.lesson.findMany({
            where: { chapter: { classId, class: scope(u) }, ...filter },
            orderBy: lessonOrder,
            ...pagination,
            select: {
              id: true,
              chapterId: true,
              order: true,
              title: true,
              kind: true,
              publishAt: true,
              _count: {
                select: {
                  progress: {
                    where: {
                      student: {
                        memberships: { some: { classId, status: "active" } },
                      },
                    },
                  },
                },
              },
            },
          }),
        ],
        { isolationLevel: "RepeatableRead" },
      );
      const videos = await this.db.attachment.findMany({
        where: {
          kind: "lesson",
          ownerId: u.id,
          status: "ready",
          mime: "video/mp4",
          resourceId: { in: rows.map((r) => r.id) },
        },
        orderBy: { createdAt: "desc" },
        distinct: ["resourceId"],
        select: { resourceId: true, durationSeconds: true },
      });
      const duration = new Map(
        videos.map((v) => [v.resourceId, v.durationSeconds]),
      );
      return {
        chapters,
        rows: rows.map((row) => ({
          ...row,
          durationSeconds: duration.get(row.id),
        })),
      };
    }
    if (outline && u.role === "student") {
      // Scheduled rows expose only order and unlock time, never draft text, files or lesson IDs.
      const now = new Date();
      const chapter = { classId, class: scope(u) };
      const where = { chapter, publishAt: { not: null } };
      const [rows, total, completed] = await this.db.$transaction(
        [
          this.db.lesson.findMany({
            where,
            select: {
              id: true,
              order: true,
              kind: true,
              title: true,
              publishAt: true,
              chapter: { select: { id: true, title: true } },
              progress: {
                where: { studentId: u.id },
                select: { seconds: true, completed: true },
              },
            },
            orderBy: lessonOrder,
            ...pagination,
          }),
          this.db.lesson.count({ where }),
          this.db.progress.count({
            where: {
              studentId: u.id,
              completed: true,
              lesson: { chapter, publishAt: { lte: now } },
            },
          }),
        ],
        { isolationLevel: "RepeatableRead" },
      );
      return {
        total,
        completed,
        rows: rows.map((l) =>
          l.publishAt && l.publishAt > now
            ? {
                order: l.order,
                unlockAt: l.publishAt,
                chapter: { id: l.chapter.id },
                progress: [],
              }
            : l,
        ),
      };
    }
    return this.db.lesson.findMany({
      where: { chapter: { classId }, ...visible(u) },
      omit: { assignmentId: u.role === "student" },
      include: { chapter: true, progress: { where: { studentId: u.id } } },
      orderBy: lessonOrder,
      ...pagination,
    });
  }
  @Post("classes/:id/lessons") create(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const { chapter, draftId, ...data } = parse(
        lesson.extend({ draftId: id.optional() }),
        body,
      );
      if (draftId) {
        check(!data.publishAt);
        const existing = await tx.lesson.findFirst({
          where: { id: draftId, chapter: { classId } },
          include: { chapter: true },
        });
        if (existing) {
          check(
            !existing.publishAt &&
              existing.chapter.title === chapter &&
              existing.title === data.title &&
              existing.content === data.content &&
              existing.kind === data.kind &&
              existing.order === data.order &&
              existing.assignmentId === (data.assignmentId ?? null),
            "Bản nháp đã thay đổi. Vui lòng mở lại bài giảng.",
          );
          return existing;
        }
      }
      if (data.assignmentId)
        found(
          await tx.assignment.findFirst({
            where: { classId, id: data.assignmentId },
            select: { id: true },
          }),
        );
      const parent = await findChapter(tx, classId, chapter);
      const l = await tx.lesson.create({
        data: {
          ...data,
          id: draftId,
          chapterId: parent.id,
          notified: !!data.publishAt && data.publishAt <= new Date(),
        },
      });
      if (l.notified)
        await notifyClass(
          tx,
          classId,
          "lesson:" + l.id,
          l.title,
          "/lessons/" + l.kind + "/" + l.id,
        );
      return l;
    });
  }
  @Post("lessons/:id/publish")
  async publish(
    @Me() u: Actor,
    @Param("id") lessonId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "lecturer");
    const { classIds, publishAt, notifyStudents, expectedUpdatedAt } = parse(
      z.strictObject({
        classIds: z.array(id).min(1).max(50),
        publishAt: date.optional(),
        notifyStudents: z.boolean(),
        expectedUpdatedAt: date,
      }),
      body,
    );
    check(new Set(classIds).size === classIds.length);
    return this.db.$transaction(async (tx) => {
      const source = await loadLesson(tx, u, lessonId);
      const origin = source.chapter.classId;
      const classes = new Map<string, { name: string; students: number }>();
      // Acquire class locks consistently, including when the source stays a draft.
      for (const classId of [...new Set([...classIds, origin])].sort()) {
        const cls = await access(tx, u, classId, true, true);
        classes.set(classId, {
          name: cls.name,
          students: cls._count.enrollments,
        });
      }
      await tx.$queryRaw`SELECT id FROM "Lesson" WHERE id=${lessonId} FOR UPDATE`;
      const lesson = await loadLesson(tx, u, lessonId);
      check(
        lesson.updatedAt.getTime() === expectedUpdatedAt.getTime(),
        "Bài giảng đã thay đổi. Vui lòng mở lại.",
      );
      check(
        !publishAt || publishAt > new Date(),
        "Chọn thời gian trong tương lai.",
      );
      await tx.$queryRaw`SELECT id FROM "Attachment" WHERE "resourceId"=${lessonId} AND kind='lesson' AND status='ready' ORDER BY id FOR UPDATE`;
      const files = await tx.attachment.findMany({
        where: {
          kind: "lesson",
          resourceId: lessonId,
          ownerId: u.id,
          status: "ready",
        },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      });
      if (lesson.kind !== "reading")
        check(
          files.some(
            (f) =>
              f.mime ===
              (lesson.kind === "video" ? "video/mp4" : "application/pdf"),
          ),
          "Vui lòng tải lên nội dung bài giảng.",
        );
      const release = publishAt ?? new Date();
      const schedule = {
        publishAt: release,
        notifyStudents,
        notified: !notifyStudents || !publishAt,
      };
      const targets = [];
      for (const classId of classIds) {
        let item: import("@prisma/client").Lesson;
        if (classId === origin) {
          item = await tx.lesson.update({
            where: { id: lesson.id },
            data: schedule,
          });
        } else {
          const parent = await findChapter(tx, classId, lesson.chapter.title);
          const last = await tx.lesson.aggregate({
            where: { chapter: { classId } },
            _max: { order: true },
          });
          item = await tx.lesson.create({
            data: {
              chapterId: parent.id,
              order: (last._max.order ?? 0) + 1,
              title: lesson.title,
              kind: lesson.kind,
              content: lesson.content,
              ...schedule,
            },
          });
          // Assignment targets, progress, notes, questions and tickets stay in their own class.
          if (files.length)
            await tx.attachment.createMany({
              data: files.map((file) => ({
                ownerId: u.id,
                kind: "lesson",
                resourceId: item.id,
                requestId: randomUUID(),
                objectKey: file.objectKey,
                filename: file.filename,
                mime: file.mime,
                size: file.size,
                status: "ready",
                durationSeconds: file.durationSeconds,
                createdAt: file.createdAt,
                captionName: file.captionName,
                captions: Array.isArray(file.captions)
                  ? file.captions
                  : undefined,
              })),
            });
        }
        if (notifyStudents && !publishAt)
          await notifyClass(
            tx,
            classId,
            "lesson:" + item.id,
            item.title,
            "/lessons/" + item.kind + "/" + item.id,
          );
        targets.push({ classId, lessonId: item.id, ...classes.get(classId)! });
      }
      if (!classIds.includes(origin))
        await tx.lesson.update({
          where: { id: lessonId },
          data: { updatedAt: new Date() },
        });
      return {
        targets,
        publishAt: release,
        scheduled: !!publishAt,
        notifyStudents,
      };
    });
  }

  @Patch("lessons/:id") edit(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "lecturer");
    const { expectedUpdatedAt, ...data } = parse(
      lesson
        .omit({ chapter: true })
        .partial()
        .extend({ expectedUpdatedAt: date.optional() }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      const initial = await loadLesson(tx, u, id);
      await access(tx, u, initial.chapter.classId, true, true);
      const old = await loadLesson(tx, u, id);
      check(
        !expectedUpdatedAt ||
          old.updatedAt.getTime() === expectedUpdatedAt.getTime(),
        "Bài giảng đã thay đổi. Vui lòng mở lại trước khi lưu.",
      );
      if (data.assignmentId)
        found(
          await tx.assignment.findFirst({
            where: { classId: old.chapter.classId, id: data.assignmentId },
            select: { id: true },
          }),
        );
      const publishAt =
        data.publishAt === undefined ? old.publishAt : data.publishAt;
      const due = !!publishAt && publishAt <= new Date();
      const l = await tx.lesson.update({
        where: { id },
        data: { ...data, notified: due },
      });
      if (due && old.notifyStudents && !old.notified)
        await notifyClass(
          tx,
          old.chapter.classId,
          "lesson:" + id,
          l.title,
          "/lessons/" + l.kind + "/" + id,
        );
      return l;
    });
  }
  @Get("lessons/:id") async read(@Me() u: Actor, @Param("id") id: string) {
    const { assignmentId, ...l } = await loadLesson(this.db, u, id);
    const linked = assignmentId
      ? await this.db.assignment.findFirst({
          where: {
            id: assignmentId,
            classId: l.chapter.classId,
            ...eligible(u),
          },
          select: {
            id: true,
            kind: true,
            title: true,
            questions: u.role === "lecturer",
          },
        })
      : null;
    const assignment = linked
      ? {
          id: linked.id,
          kind: linked.kind,
          title: linked.title,
          count: Array.isArray(linked.questions)
            ? linked.questions.length
            : undefined,
        }
      : null;
    const where = { lessonId: id, studentId: u.id };
    const order = await this.db.lesson.findMany({
      where: {
        chapter: { classId: l.chapter.classId, class: scope(u) },
        ...visible(u),
      },
      orderBy: lessonOrder,
      select: { id: true, kind: true, title: true, order: true },
    });
    const index = order.findIndex((row) => row.id === id);
    return {
      ...l,
      assignment,
      previous: index > 0 ? order[index - 1] : null,
      next: index >= 0 ? (order[index + 1] ?? null) : null,
      progress: await this.db.progress.findMany({ where }),
      notes: await this.db.note.findMany({
        where,
        orderBy: { seconds: "asc" },
      }),
    };
  }
  @Post("lessons/:id/progress") progress(
    @Me() u: Actor,
    @Param("id") lessonId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "student");
    const data = parse(
      z.strictObject({
        seconds: seconds.optional(),
        completed: z.literal(true).optional(),
      }),
      body,
    );
    return this.db.$transaction(async (tx) => {
      await loadLesson(tx, u, lessonId, true);
      const key = { studentId: u.id, lessonId };
      // A later playback position must not move the first completion to another day.
      const first = data.completed ? new Date() : null;
      if (first) {
        await tx.progress.updateMany({
          where: { ...key, completed: false },
          data: { completed: true, completedAt: first },
        });
      }
      return tx.progress.upsert({
        where: { studentId_lessonId: key },
        create: { ...key, ...data, completedAt: first },
        update: data,
      });
    });
  }
  @Post("lessons/:id/notes") add(
    @Me() u: Actor,
    @Param("id") lessonId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "student");
    return this.addPrivateNote(u, lessonId, body);
  }
  @Post("lessons/:id/preview-notes")
  previewNote(
    @Me() u: Actor,
    @Param("id") lessonId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "lecturer");
    return this.addPrivateNote(u, lessonId, body);
  }
  private addPrivateNote(u: Actor, lessonId: string, body: unknown) {
    return this.db.$transaction(async (tx) => {
      await loadLesson(tx, u, lessonId, true);
      return tx.note.create({
        data: { ...parse(note, body), lessonId, studentId: u.id },
      });
    });
  }
  @Patch("notes/:id") change(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.save(u, id, parse(note, body));
  }
  @Delete("notes/:id") remove(@Me() u: Actor, @Param("id") id: string) {
    return this.save(u, id);
  }
  private save(u: Actor, id: string, data?: z.infer<typeof note>) {
    return this.db.$transaction(async (tx) => {
      const where = { id, studentId: u.id };
      const n = found(await tx.note.findFirst({ where }));
      await loadLesson(tx, u, n.lessonId, true);
      return data ? tx.note.update({ where, data }) : tx.note.delete({ where });
    });
  }
}
