import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Injectable,
} from "@nestjs/common";
import { z } from "zod";
import { access, person, scope } from "./classes";
import { Me } from "./auth";
import {
  Actor,
  Db,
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
import { notify, loadLesson } from "./content";
import { period } from "./learning";

export async function room(tx: Tx, u: Actor, id: string, write = false) {
  const conversation = found(
    await tx.conversation.findFirst({
      where: {
        id,
        class: scope(u),
        OR: [{ group: true }, { participants: { some: { userId: u.id } } }],
      },
      include: { participants: true },
    }),
  );
  const cls = await access(tx, u, conversation.classId, write);
  return { conversation, cls };
}
export async function recipients(tx: Tx, classId: string) {
  const cls = await tx.class.findUniqueOrThrow({
    where: { id: classId },
    include: { enrollments: { where: { status: "active" } } },
  });
  return [cls.lecturerId, ...cls.enrollments.map((e) => e.studentId)];
}
@Injectable()
export class Chat {
  changed?: (id: string) => Promise<void>;
  constructor(private db: Db) {}
  async send(u: Actor, conversationId: string, body: unknown) {
    const input = parse(
      z.strictObject({ content: text, clientMessageId: name }),
      body,
    );
    const saved = await this.db.$transaction(async (tx) => {
      const { conversation, cls } = await room(tx, u, conversationId, true);
      check(!conversation.group || !cls.chatDisabled, "Trò chuyện đã tắt");
      const users = await recipients(tx, cls.id);
      const audience = conversation.group
        ? users
        : conversation.participants.map((p) => p.userId);
      check(audience.every((id) => users.includes(id)));
      const key = {
        senderId: u.id,
        conversationId,
        clientMessageId: input.clientMessageId,
      };
      const previous = await tx.message.findUnique({
        where: { conversationId_senderId_clientMessageId: key },
      });
      if (previous) {
        check(previous.content === input.content);
        return previous;
      }
      const message = await tx.message.create({ data: { ...input, ...key } });
      await notify(
        tx,
        audience.filter((id) => id !== u.id),
        "message:" + message.id,
        "Tin nhắn mới",
        conversation.group
          ? "/chat/group/" + conversationId
          : "/chat/" + conversationId,
      );
      return message;
    });
    await this.changed?.(conversationId);
    return saved;
  }
}
@Controller()
export class Community {
  constructor(
    private db: Db,
    private chat: Chat,
  ) {}
  @Post("classes/:id/conversations") open(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    const { peerId } = parse(z.strictObject({ peerId: id.optional() }), body);
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true);
      const users = await recipients(tx, classId);
      if (peerId) check(u.id !== peerId && users.includes(peerId));
      const ids = peerId ? [u.id, peerId].sort() : [u.id];
      const key = classId + ":" + (peerId ? ids.join(":") : "group");
      return tx.conversation.upsert({
        where: { key },
        create: {
          classId,
          key,
          group: !peerId,
          participants: { create: ids.map((userId) => ({ userId })) },
        },
        update: {},
      });
    });
  }
  @Get("conversations") async list(@Me() u: Actor, @Query() q: unknown) {
    const rows = await this.db.conversation.findMany({
      where: {
        class: scope(u),
        OR: [{ group: true }, { participants: { some: { userId: u.id } } }],
      },
      include: {
        class: { select: { name: true } },
        participants: { include: { user: { select: person } } },
        messages: {
          orderBy: { seq: "desc" },
          take: 1,
          include: { sender: { select: person } },
        },
      },
      orderBy: { createdAt: "desc" },
      ...parse(z.strictObject(page), q),
    });
    const counts = rows.length
      ? await this.db.message.groupBy({
          by: ["conversationId"],
          where: {
            deleted: false,
            senderId: { not: u.id },
            OR: rows.map((c) => ({
              conversationId: c.id,
              seq: {
                gt: c.participants.find((p) => p.userId === u.id)?.cursor ?? 0,
              },
            })),
          },
          _count: { _all: true },
        })
      : [];
    const unread = new Map(
      counts.map((c) => [c.conversationId, c._count._all]),
    );
    return rows.map((c) => ({
      id: c.id,
      group: c.group,
      title: c.group
        ? c.class.name
        : c.participants.find((p) => p.userId !== u.id)?.user.fullName,
      className: c.class.name,
      latest: c.messages[0],
      unread: unread.has(c.id),
      unreadCount: unread.get(c.id) ?? 0,
    }));
  }
  @Get("conversations/:id/messages") async history(
    @Me() u: Actor,
    @Param("id") conversationId: string,
    @Query() q: unknown,
  ) {
    const { conversation, cls } = await room(this.db, u, conversationId);
    const { before } = parse(
      z.strictObject({ before: z.coerce.number().int().positive().optional() }),
      q,
    );
    const messages = await this.db.message.findMany({
      where: { conversationId, seq: { lt: before } },
      include: { sender: { select: person } },
      orderBy: { seq: "desc" },
      take: 50,
    });
    // Furthest message any other member has read, for "Đã xem" on the caller's messages.
    const others = await this.db.participant.findMany({
      where: { conversationId, userId: { not: u.id } },
      select: { cursor: true },
    });
    return {
      messages: messages.reverse(),
      readCursor: Math.max(0, ...others.map((p) => p.cursor)),
      attachments: await this.db.attachment.findMany({
        where: {
          kind: "message",
          status: "ready",
          resourceId: {
            in: messages.filter((m) => !m.deleted).map((m) => m.id),
          },
        },
        select: {
          resourceId: true,
          id: true,
          mime: true,
          size: true,
          ownerId: true,
        },
      }),
      group: conversation.group,
      classId: cls.id,
      disabled: cls.chatDisabled && conversation.group,
    };
  }
  @Post("conversations/:id/messages") send(
    @Me() u: Actor,
    @Param("id") cid: string,
    @Body() body: unknown,
  ) {
    return this.chat.send(u, cid, body);
  }
  @Post("conversations/:id/read") async read(
    @Me() u: Actor,
    @Param("id") conversationId: string,
    @Body() body: unknown,
  ) {
    const { seq } = parse(
      z.strictObject({ seq: z.number().int().positive() }),
      body,
    );
    await room(this.db, u, conversationId);
    found(await this.db.message.findFirst({ where: { conversationId, seq } }));
    const key = { conversationId, userId: u.id };
    await this.db.participant.upsert({
      where: { conversationId_userId: key },
      create: { ...key, cursor: seq },
      update: {},
    });
    return this.db.participant.updateMany({
      where: { ...key, cursor: { lt: seq } },
      data: { cursor: seq },
    });
  }
  @Delete("messages/:id") remove(@Me() u: Actor, @Param("id") id: string) {
    return this.edit(u, id, false);
  }
  @Post("messages/:id/pin") pin(@Me() u: Actor, @Param("id") id: string) {
    return this.edit(u, id, true);
  }
  private edit(u: Actor, id: string, pin: boolean) {
    return this.db.$transaction(async (tx) => {
      const m = found(
        await tx.message.findFirst({
          where: { id, senderId: pin ? undefined : u.id, deleted: false },
        }),
      );
      const { conversation } = await room(tx, u, m.conversationId, true);
      if (pin) {
        requireRole(u, "lecturer");
        check(conversation.group);
      }
      return tx.message.update({
        where: { id },
        data: pin
          ? { pinned: !m.pinned }
          : { deleted: true, pinned: false, content: "" },
      });
    });
  }
  @Get("lessons/:id/questions") async questions(
    @Me() u: Actor,
    @Param("id") lessonId: string,
    @Query() q: unknown,
  ) {
    await loadLesson(this.db, u, lessonId);
    return this.db.question.findMany({
      where: { lessonId },
      include: {
        author: { select: person },
        answers: {
          include: {
            author: { select: person },
            _count: { select: { votes: true } },
            votes: { where: { userId: u.id } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
      ...parse(z.strictObject(page), q),
    });
  }
  @Post("lessons/:id/questions") ask(
    @Me() u: Actor,
    @Param("id") lessonId: string,
    @Body() body: unknown,
  ) {
    return this.db.$transaction(async (tx) => {
      await loadLesson(tx, u, lessonId, true);
      return tx.question.create({
        data: {
          lessonId,
          authorId: u.id,
          ...parse(z.strictObject({ content: text }), body),
        },
      });
    });
  }
  @Post("questions/:id/answers") answer(
    @Me() u: Actor,
    @Param("id") questionId: string,
    @Body() body: unknown,
  ) {
    return this.db.$transaction(async (tx) => {
      const q = found(
        await tx.question.findUnique({ where: { id: questionId } }),
      );
      await loadLesson(tx, u, q.lessonId, true);
      return tx.answer.create({
        data: {
          questionId,
          authorId: u.id,
          ...parse(z.strictObject({ content: text }), body),
        },
      });
    });
  }
  @Post("answers/:id/vote") vote(@Me() u: Actor, @Param("id") id: string) {
    return this.mark(u, id, false);
  }
  @Post("answers/:id/accept") accept(@Me() u: Actor, @Param("id") id: string) {
    return this.mark(u, id, true);
  }
  private mark(u: Actor, id: string, accept: boolean) {
    return this.db.$transaction(async (tx) => {
      const a = found(
        await tx.answer.findUnique({
          where: { id },
          include: { question: true },
        }),
      );
      await loadLesson(tx, u, a.question.lessonId, true);
      if (accept) {
        requireRole(u, "lecturer");
        await tx.answer.updateMany({
          where: { questionId: a.questionId },
          data: { accepted: false },
        });
        return tx.answer.update({ where: { id }, data: { accepted: true } });
      }
      const key = { answerId: id, userId: u.id };
      return tx.vote.upsert({
        where: { answerId_userId: key },
        create: key,
        update: {},
      });
    });
  }
  @Get("events") events(@Me() u: Actor, @Query() q: unknown) {
    const { from, to, ...p } = parse(
      z
        .strictObject({ from: date, to: date, ...page })
        .refine((v) => v.to > v.from && +v.to - +v.from <= 62 * 86400000),
      q,
    );
    return this.db.event.findMany({
      ...p,
      where: {
        OR: [{ classId: null, ownerId: u.id }, { class: scope(u) }],
        startsAt: { lt: to },
        endsAt: { gt: from },
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    });
  }
  @Post("events") create(@Me() u: Actor, @Body() body: unknown) {
    const input = parse(period.safeExtend({ classId: id.optional() }), body);
    return this.db.$transaction(async (tx) => {
      if (input.classId) await access(tx, u, input.classId, true, true);
      return tx.event.create({ data: { ...input, ownerId: u.id } });
    });
  }
  @Patch("events/:id") change(
    @Me() u: Actor,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.event(u, id, parse(period, body));
  }
  @Delete("events/:id") delete(@Me() u: Actor, @Param("id") id: string) {
    return this.event(u, id);
  }
  private event(u: Actor, id: string, data?: z.infer<typeof period>) {
    return this.db.$transaction(async (tx) => {
      const where = { id, ownerId: u.id };
      const e = found(await tx.event.findFirst({ where }));
      if (e.classId) await access(tx, u, e.classId, true, true);
      return data
        ? tx.event.update({ where, data })
        : tx.event.delete({ where });
    });
  }
  @Get("notifications/unread") unread(@Me() u: Actor) {
    return this.db.notification.count({ where: { userId: u.id, read: false } });
  }
  @Get("notifications") inbox(@Me() u: Actor, @Query() q: unknown) {
    const { unread, ...pagination } = parse(
      z.strictObject({
        ...page,
        unread: z.enum(["true", "false"]).optional(),
      }),
      q,
    );
    return this.db.notification.findMany({
      where: { userId: u.id, read: unread === "true" ? false : undefined },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...pagination,
    });
  }
  @Post("notifications/:id/read") seen(
    @Me() u: Actor,
    @Param("id") id: string,
  ) {
    return this.db.notification.updateMany({
      where: { userId: u.id, id: id === "all" ? undefined : id },
      data: { read: true },
    });
  }
}
