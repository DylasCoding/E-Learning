import {
  Body,
  Controller,
  Post,
  INestApplication,
  Injectable,
  OnModuleDestroy,
} from "@nestjs/common";
import { Server } from "socket.io";
import { z } from "zod";
import { Db, config, Actor, parse, found } from "./core";
import { Me, Access } from "./auth";
import { Chat, room } from "./community";
import { notifyClass } from "./content";
import { finish } from "./assessments";
import { removeStoredFile } from "./files";

@Controller()
export class Devices {
  constructor(private db: Db) {}
  @Post("devices") async register(@Me() u: Actor, @Body() body: unknown) {
    const { token } = parse(
      z.strictObject({
        token: z.string().regex(/^(Expo|Exponent)PushToken\[[\w-]{10,200}\]$/),
      }),
      body,
    );
    const { family } = found(
      await this.db.session.findFirst({
        where: { id: u.sessionId, userId: u.id, revoked: null },
      }),
    );
    await this.db.device.upsert({
      where: { token },
      create: { token, userId: u.id, family },
      update: { family, userId: u.id, createdAt: new Date() },
    });
    return { registered: true };
  }
}
@Injectable()
export class Delivery implements OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private io?: Server;
  private busy = false;
  constructor(
    private db: Db,
    private access: Access,
    private chat: Chat,
  ) {}
  start(app: INestApplication) {
    const origin = config().WEB_ORIGIN;
    const io = (this.io = new Server(app.getHttpServer(), {
      cors: { origin },
      maxHttpBufferSize: 32768,
    }));
    io.use(async (s, next) => {
      try {
        if (s.handshake.headers.origin && s.handshake.headers.origin !== origin)
          throw Error();
        s.data.user = await this.access.identify(s.handshake.auth.token);
        next();
      } catch {
        next(Error("Unauthorized"));
      }
    });
    io.on("connection", (socket) => {
      const actor = () => this.access.identify(socket.handshake.auth.token);
      const events: number[] = [];
      const limit = () => {
        const now = Date.now();
        while (events.length && events[0] < now - 60000) events.shift();
        return events.push(now) <= 90;
      };
      socket.on("join", async (id, ack) => {
        if (typeof ack !== "function") return;
        try {
          if (!limit() || typeof id !== "string") throw Error();
          await room(this.db, await actor(), id);
          await socket.join("conversation:" + id);
          ack(true);
        } catch {
          ack(false);
        }
      });
      socket.on("send", async (payload, ack) => {
        if (typeof ack !== "function") return;
        try {
          if (!limit() || typeof payload?.id !== "string") throw Error();
          const saved = await this.chat.send(
            await actor(),
            payload.id,
            payload.body,
          );
          ack({ id: saved.id });
        } catch {
          ack({ error: true });
        }
      });
    });
    this.chat.changed = async (id) => {
      const sockets = await io.in("conversation:" + id).fetchSockets();
      await Promise.all(
        sockets.map(async (s) => {
          try {
            const u = await this.access.identify(s.handshake.auth.token);
            await room(this.db, u, id);
            s.emit("changed", id);
          } catch {
            s.disconnect();
          }
        }),
      );
    };
    if (config().NODE_ENV !== "test")
      this.timer = setInterval(
        () =>
          void this.tick().catch(() => console.error("delivery_job_failed")),
        15000,
      );
  }
  onModuleDestroy() {
    clearInterval(this.timer);
    this.io?.disconnectSockets();
    this.io?.close();
  }
  async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      const db = this.db;
      const due = { notified: false, publishAt: { lte: new Date() } };
      for (const a of await db.announcement.findMany({ where: due, take: 50 }))
        await db.$transaction(async (tx) => {
          if (
            (
              await tx.announcement.updateMany({
                where: { id: a.id, ...due },
                data: { notified: true },
              })
            ).count
          )
            await notifyClass(
              tx,
              a.classId,
              "announcement:" + a.id,
              a.title,
              "/class/announcement/" + a.id,
              a.recipientIds,
            );
        });
      for (const l of await db.lesson.findMany({
        where: { ...due, notifyStudents: true },
        include: { chapter: true },
        take: 50,
      }))
        await db.$transaction(async (tx) => {
          if (
            (
              await tx.lesson.updateMany({
                where: { id: l.id, ...due, notifyStudents: true },
                data: { notified: true },
              })
            ).count
          )
            await notifyClass(
              tx,
              l.chapter.classId,
              "lesson:" + l.id,
              l.title,
              "/lessons/" + l.kind + "/" + l.id,
            );
        });
      for (const a of await db.attempt.findMany({
        where: { expiresAt: { lte: new Date() }, finishedAt: null },
        take: 50,
      }))
        await db.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT id FROM "Attempt" WHERE id=${a.id} FOR UPDATE`;
          await finish(
            tx,
            await tx.attempt.findUniqueOrThrow({ where: { id: a.id } }),
          );
        });
      // Claim only abandoned, unattached uploads. Publishing transfers them atomically.
      await db.attachment.updateMany({
        where: {
          kind: "announcementDraft",
          status: "ready",
          createdAt: { lt: new Date(Date.now() - 86400000) },
        },
        data: { status: "deleting" },
      });
      for (const a of await db.attachment.findMany({
        where: {
          status: { in: ["pending", "writing", "deleting"] },
          createdAt: { lt: new Date(Date.now() - 3600000) },
        },
        take: 20,
      })) {
        const claimed = await db.attachment.updateMany({
          where: {
            id: a.id,
            status: { in: ["pending", "writing", "deleting"] },
          },
          data: { status: "deleting" },
        });
        if (claimed.count) await removeStoredFile(db, a);
      }
      if (process.env.EXPO_PUSH_ACCESS_TOKEN && config().NODE_ENV !== "test")
        await this.push();
    } finally {
      this.busy = false;
    }
  }
  private async push() {
    const db = this.db;
    const notices = await db.notification.findMany({
      where: {
        read: false,
        createdAt: { gte: new Date(Date.now() - 86400000) },
        user: { push: true, devices: { some: { family: { not: null } } } },
        deliveries: { none: {} },
      },
      orderBy: { createdAt: "desc" },
      include: { user: { include: { devices: true } } },
      take: 50,
    });
    for (const n of notices)
      await db.delivery.createMany({
        data: n.user.devices
          .filter((d) => d.createdAt <= n.createdAt)
          .map((d) => ({
            notificationId: n.id,
            token: d.token,
            state: "send",
          })),
        skipDuplicates: true,
      });
    for (const d of await db.delivery.findMany({
      where: {
        state: { in: ["send", "receipt"] },
        nextAt: { lte: new Date() },
      },
      include: { notification: true },
      take: 25,
    })) {
      const where = { id: d.id };
      const device = await db.device.findFirst({
        where: {
          token: d.token,
          userId: d.notification.userId,
          user: { push: true },
          createdAt: { lte: d.notification.createdAt },
        },
      });
      if (
        !device?.family ||
        !(await db.session.count({
          where: {
            family: device.family,
            userId: device.userId,
            revoked: null,
            expires: { gt: new Date() },
          },
        }))
      ) {
        await db.delivery.update({ where, data: { state: "cancelled" } });
        continue;
      }
      try {
        const response = await fetch(
          "https://exp.host/--/api/v2/push/" +
            (d.ticket ? "getReceipts" : "send"),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + process.env.EXPO_PUSH_ACCESS_TOKEN,
            },
            body: JSON.stringify(
              d.ticket
                ? { ids: [d.ticket] }
                : [
                    {
                      to: d.token,
                      title: "Nét Học",
                      body: "Bạn có thông báo mới",
                      data: { path: "/notifications" },
                    },
                  ],
            ),
            signal: AbortSignal.timeout(8000),
          },
        );
        if (!response.ok) throw Error();
        const { data } = await response.json();
        const result = d.ticket ? data[d.ticket] : data[0];
        if (result?.details?.error === "DeviceNotRegistered") {
          await db.device.deleteMany({
            where: { token: d.token, userId: d.notification.userId },
          });
          await db.delivery.update({ where, data: { state: "invalid" } });
          continue;
        }
        if (result?.status !== "ok") throw Error();
        await db.delivery.update({
          where,
          data: {
            state: d.ticket ? "done" : "receipt",
            ticket: result.id ?? d.ticket,
            nextAt: new Date(Date.now() + 900000),
          },
        });
      } catch {
        console.error("push_delivery_failed");
        await db.delivery.update({
          where,
          data: {
            tries: { increment: 1 },
            state: d.tries >= 5 ? "failed" : d.state,
            nextAt: new Date(Date.now() + 60000 * 2 ** d.tries),
          },
        });
      }
    }
  }
}
