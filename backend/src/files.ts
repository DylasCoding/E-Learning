import {
  Body,
  Patch,
  Injectable,
  ExecutionContext,
  UseGuards,
  Controller,
  Delete,
  Get,
  Post,
  Param,
  Query,
  Res,
  Headers,
  UseInterceptors,
  UploadedFile,
  UnauthorizedException,
  BadRequestException,
  UnsupportedMediaTypeException,
  PayloadTooLargeException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { JwtService } from "@nestjs/jwt";
import {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { resolve } from "node:path";
import { Response } from "express";
import { mkdir, rename, writeFile, rm } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { inspectLessonFile, subtitles } from "./lesson-media";
import { z } from "zod";
import {
  Db,
  Actor,
  found,
  check,
  secret,
  config,
  parse,
  requireRole,
  name,
  id,
} from "./core";
import { Me } from "./auth";
import { eligible, access } from "./classes";
import { room } from "./community";
import { docx, validateDocx } from "./docx";
import { loadLesson, visiblePost } from "./content";
const target = z.strictObject({
  kind: z.enum([
    "lesson",
    "submission",
    "essayDraft",
    "message",
    "leave",
    "avatar",
    "cover",
    "announcement",
    "announcementDraft",
    "meeting",
  ]),
  resourceId: id,
});
const meta = {
  durationSeconds: true,
  captionName: true,
  filename: true,
  id: true,
  mime: true,
  size: true,
  status: true,
  createdAt: true,
  ownerId: true,
};
const bucket =
  process.env.NODE_ENV === "test" ? undefined : process.env.S3_BUCKET;
const storage = bucket
  ? new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.AWS_REGION || "us-east-1",
      forcePathStyle: true,
    })
  : null;
const jwt = () => new JwtService({ secret: config().JWT_SECRET + ":download" });
const dir = resolve(__dirname, "../.local/private") + "/";
export async function erase(key: string) {
  if (storage)
    await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  else await rm(dir + key, { force: true });
}
// Only ready lessons can be shared. A publisher locks the source attachment
// before copying its metadata, so marking it deleting closes that path first.
export async function removeStoredFile(
  db: Db,
  a: { id: string; objectKey: string },
) {
  const retained = await db.attachment.findFirst({
    where: { objectKey: a.objectKey, status: "ready", id: { not: a.id } },
    select: { id: true },
  });
  if (!retained) await erase(a.objectKey);
  await db.attachment.deleteMany({
    where: { id: a.id, status: { not: "ready" } },
  });
}

function detect(bytes: Buffer) {
  if (
    bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
    bytes.subarray(-8, -4).toString() === "IEND"
  )
    return "image/png";
  if (
    bytes.subarray(0, 3).toString("hex") === "ffd8ff" &&
    bytes.subarray(-2).toString("hex") === "ffd9"
  )
    return "image/jpeg";
  if (
    bytes.subarray(0, 5).toString() === "%PDF-" &&
    bytes.subarray(-1024).includes("%%EOF") &&
    !/\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(bytes.toString("latin1"))
  )
    return "application/pdf";
  if (
    bytes.length >= 32 &&
    bytes.subarray(4, 8).toString() === "ftyp" &&
    bytes.includes("mdat") &&
    bytes.includes("moov")
  )
    return "video/mp4";
  throw new UnsupportedMediaTypeException();
}
// Reject unauthorized requests before Multer allocates disk space for a lesson upload.
@Injectable()
class LessonMediaGuard {
  constructor(private db: Db) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx
      .switchToHttp()
      .getRequest<{ user: Actor; params: { id: string } }>();
    requireRole(req.user, "lecturer");
    const a = found(
      await this.db.attachment.findFirst({
        where: { id: req.params.id, ownerId: req.user.id, kind: "lesson" },
      }),
    );
    const lesson = await loadLesson(this.db, req.user, a.resourceId);
    const course = await access(this.db, req.user, lesson.chapter.classId);
    check(
      !course.archived &&
        (a.status === "ready" ||
          (a.status === "pending" &&
            Date.now() - a.createdAt.getTime() < 900000)),
    );
    return true;
  }
}

@Controller("files")
export class Files {
  constructor(private db: Db) {}
  private async allowed(
    u: Actor,
    { kind, resourceId: id }: { kind: string; resourceId: string },
    write = false,
  ) {
    if (kind === "announcementDraft")
      return access(this.db, u, id, write, true);
    if (kind === "cover") return access(this.db, u, id, write, write);
    if (kind === "avatar") {
      found(id === u.id ? u : null);
      return;
    }
    if (kind === "announcement" || kind === "meeting") {
      const resource =
        kind === "meeting"
          ? await this.db.meeting.findUnique({
              where: { id },
              select: { classId: true },
            })
          : await this.db.announcement.findFirst({
              where: {
                id,
                ...visiblePost(u),
              },
              select: { classId: true },
            });
      return access(this.db, u, found(resource).classId, write, write);
    }
    if (kind === "lesson") {
      const lesson = await loadLesson(this.db, u, id);
      return access(this.db, u, lesson.chapter.classId, write, write);
    }
    if (kind === "message") {
      const m = found(
        await this.db.message.findFirst({ where: { id, deleted: false } }),
      );
      const { conversation, cls } = await room(
        this.db,
        u,
        m.conversationId,
        write,
      );
      if (write)
        check(
          m.senderId === u.id && (!conversation.group || !cls.chatDisabled),
        );
      return cls;
    }
    if (kind === "essayDraft") {
      const draft = found(
        await this.db.essayDraft.findFirst({
          where: { id, studentId: u.id, assignment: eligible(u) },
          include: { assignment: true },
        }),
      );
      const { assignment: a } = draft;
      if (write)
        check(a.opensAt <= new Date() && (a.late || a.dueAt >= new Date()));
      return access(this.db, u, a.classId, write);
    }
    if (kind === "submission") {
      const s = found(
        await this.db.submission.findFirst({
          where: {
            id,
            assignment: eligible(u),
            withdrawnAt: null,
            studentId: u.role === "student" ? u.id : undefined,
          },
          include: { assignment: true, grades: true },
        }),
      );
      if (write)
        check(
          s.studentId === u.id &&
            !s.sourceDraftId &&
            !s.grades.length &&
            (s.assignment.late || s.assignment.dueAt >= new Date()),
        );
      return access(this.db, u, s.assignment.classId, write);
    }
    const l = found(
      await this.db.leave.findFirst({
        where: {
          id,
          studentId: u.role === "student" ? u.id : undefined,
          status:
            u.role === "student"
              ? undefined
              : { notIn: ["draft", "cancelled"] },
        },
        include: { meeting: true },
      }),
    );
    if (write)
      check(l.studentId === u.id && ["draft", "pending"].includes(l.status));
    return access(this.db, u, l.meeting.classId, write);
  }
  @Post() async intent(@Me() u: Actor, @Body() body: unknown) {
    const input = parse(target.extend({ requestId: name }), body);
    await this.allowed(u, input, true);
    const a = await this.db.attachment.upsert({
      where: {
        ownerId_requestId: { ownerId: u.id, requestId: input.requestId },
      },
      create: { ownerId: u.id, ...input, objectKey: secret() },
      update: {},
    });
    check(a.kind === input.kind && a.resourceId === input.resourceId);
    return { id: a.id, status: a.status };
  }
  @Post(":id/lesson-content")
  @UseGuards(LessonMediaGuard)
  @UseInterceptors(
    FileInterceptor("file", {
      dest: dir + "incoming",
      limits: { fileSize: 500 * 1024 * 1024 + 1, files: 1, fields: 0 },
    }),
  )
  async lessonContent(
    @Me() u: Actor,
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file?.path) throw new BadRequestException();
    try {
      const a = found(
        await this.db.attachment.findFirst({
          where: { id, ownerId: u.id, kind: "lesson" },
        }),
      );
      await this.allowed(u, a, true);
      if (a.status === "ready") return { id };
      if (file.size > 500 * 1024 * 1024) throw new PayloadTooLargeException();
      const { mime, durationSeconds } = await inspectLessonFile(file);
      return await this.storeFile(u, a, file, mime, durationSeconds);
    } finally {
      await rm(file.path, { force: true });
    }
  }

  @Patch(":id/captions")
  async saveCaptions(
    @Me() u: Actor,
    @Param("id") fileId: string,
    @Body() body: unknown,
  ) {
    requireRole(u, "lecturer");
    const { filename, content } = parse(
      z.strictObject({
        filename: name.regex(/\.(srt|vtt)$/i),
        content: z.string().min(1).max(90000),
      }),
      body,
    );
    const captions = subtitles(content);
    return this.db.$transaction(async (tx) => {
      const a = found(
        await tx.attachment.findFirst({
          where: {
            id: fileId,
            kind: "lesson",
            ownerId: u.id,
            status: "ready",
            mime: "video/mp4",
          },
        }),
      );
      await loadLesson(tx, u, a.resourceId, true);
      return tx.attachment.update({
        where: { id: fileId, status: "ready" },
        data: { captionName: filename, captions },
        select: meta,
      });
    });
  }

  @Get(":id/captions")
  async getCaptions(@Me() u: Actor, @Param("id") fileId: string) {
    const a = found(
      await this.db.attachment.findFirst({
        where: {
          id: fileId,
          kind: "lesson",
          status: "ready",
          mime: "video/mp4",
        },
      }),
    );
    await this.allowed(u, a);
    return a.captions ?? [];
  }
  @Post(":id/bytes")
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 32 * 1024 * 1024, files: 1, fields: 0 },
    }),
  )
  async bytes(
    @Me() u: Actor,
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const a = found(
      await this.db.attachment.findFirst({ where: { id, ownerId: u.id } }),
    );
    await this.allowed(u, a, true);
    if (a.status === "ready") return { id };
    if (!file?.buffer) throw new BadRequestException();
    if (a.kind === "essayDraft" && file.size > 20 * 1024 * 1024)
      throw new PayloadTooLargeException();
    const post = ["announcementDraft", "announcement"].includes(a.kind);
    if ((post || a.kind === "cover") && file.size > 10 * 1024 * 1024)
      throw new PayloadTooLargeException();
    const mime =
      post && file.mimetype === docx
        ? await validateDocx(file.buffer)
        : detect(file.buffer);
    if (a.kind === "cover" && !["image/jpeg", "image/png"].includes(mime))
      throw new UnsupportedMediaTypeException();
    if (
      a.kind === "avatar" &&
      (!mime.startsWith("image/") || file.size > 2 * 1024 * 1024)
    )
      throw new UnsupportedMediaTypeException();
    if (mime !== file.mimetype || (mime === "video/mp4" && a.kind !== "lesson"))
      throw new UnsupportedMediaTypeException();
    return this.storeFile(u, a, file, mime);
  }
  private async storeFile(
    u: Actor,
    a: import("@prisma/client").Attachment,
    file: Express.Multer.File,
    mime: string,
    durationSeconds?: number,
  ) {
    const { id } = a;
    check(Date.now() - a.createdAt.getTime() < 900000);
    check(
      (
        await this.db.attachment.updateMany({
          where: { id, status: "pending" },
          data: { status: "writing" },
        })
      ).count,
    );
    try {
      if (storage)
        await storage.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: a.objectKey,
            Body: file.path ? createReadStream(file.path) : file.buffer,
            ContentLength: file.size,
            ContentType: mime,
          }),
        );
      else {
        await mkdir(dir, { recursive: true });
        if (file.path) await rename(file.path, dir + a.objectKey);
        else await writeFile(dir + a.objectKey, file.buffer);
      }
      await this.allowed(u, a, true);
      return await this.db.$transaction(async (tx) => {
        if (a.kind === "lesson") await loadLesson(tx, u, a.resourceId, true);
        if (a.kind === "essayDraft") {
          const draft = found(
            await tx.essayDraft.findFirst({
              where: {
                id: a.resourceId,
                studentId: u.id,
                assignment: eligible(u),
              },
              include: { assignment: true },
            }),
          );
          await access(tx, u, draft.assignment.classId, true);
          found(
            await tx.essayDraft.findUnique({ where: { id: a.resourceId } }),
          );
          check(draft.assignment.late || draft.assignment.dueAt >= new Date());
          check(
            (await tx.attachment.count({
              where: {
                kind: a.kind,
                resourceId: a.resourceId,
                status: "ready",
              },
            })) < 10,
            "Tối đa 10 tệp.",
          );
        }
        return tx.attachment.update({
          where: { id, status: "writing" },
          data: {
            status: "ready",
            mime,
            size: file.size,
            durationSeconds,
            filename: [
              "announcement",
              "announcementDraft",
              "meeting",
              "lesson",
              "essayDraft",
              "leave",
            ].includes(a.kind)
              ? file.originalname
                  .replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, "_")
                  .slice(-140)
              : null,
          },
          select: meta,
        });
      });
    } catch (e) {
      await erase(a.objectKey);
      await this.db.attachment.updateMany({
        where: { id, status: "writing" },
        data: { status: "pending" },
      });
      throw e;
    }
  }
  @Get(":kind/:resourceId/list") async list(
    @Me() u: Actor,
    @Param() params: unknown,
  ) {
    const input = parse(target, params);
    await this.allowed(u, input);
    return this.db.attachment.findMany({
      where: { ...input, status: "ready" },
      select: meta,
      orderBy: { createdAt: "desc" },
      take: ["avatar", "cover"].includes(input.kind) ? 1 : 100,
    });
  }
  @Post(":id/ticket") async sign(@Me() u: Actor, @Param("id") id: string) {
    const a = found(
      await this.db.attachment.findFirst({ where: { id, status: "ready" } }),
    );
    await this.allowed(u, a);
    const ticket = jwt().sign({ sid: u.sessionId, id }, { expiresIn: "5m" });
    return { path: "/files/" + id + "/raw?ticket=" + ticket };
  }
  @Get(":id/raw") async download(
    @Me() u: Actor,
    @Param("id") id: string,
    @Query("ticket") ticket: string,
    @Headers("range") range: string | undefined,
    @Res() res: Response,
  ) {
    try {
      const claims = jwt().verify(ticket);
      if (claims.id !== id || claims.sid !== u.sessionId) throw Error();
    } catch {
      throw new UnauthorizedException();
    }
    const a = found(
      await this.db.attachment.findFirst({ where: { id, status: "ready" } }),
    );
    await this.allowed(u, a);
    const size = a.size!;
    let start = 0,
      end = size - 1;
    if (range) {
      const parts = /^bytes=(\d+)-(\d*)$/.exec(range);
      start = Number(parts?.[1]);
      end = parts?.[2] ? Math.min(end, Number(parts[2])) : end;
      if (!parts || start > end) {
        res
          .status(416)
          .set("Content-Range", "bytes */" + size)
          .end();
        return;
      }
      res
        .status(206)
        .set("Content-Range", "bytes " + start + "-" + end + "/" + size);
    }
    const stream = storage
      ? ((
          await storage.send(
            new GetObjectCommand({
              Bucket: bucket,
              Key: a.objectKey,
              Range: "bytes=" + start + "-" + end,
            }),
          )
        ).Body as Readable)
      : createReadStream(dir + a.objectKey, { start, end });
    res.set({
      "Content-Type": a.mime!,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Content-Disposition":
        a.mime === docx
          ? 'attachment; filename="nethoc-' + id + '.docx"'
          : 'inline; filename="nethoc-' +
            id +
            "." +
            a.mime!.split("/")[1] +
            '"',
    });
    try {
      await pipeline(stream, res);
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code !== "ERR_STREAM_PREMATURE_CLOSE"
      )
        throw error;
    }
  }
  @Delete(":id") async remove(@Me() u: Actor, @Param("id") id: string) {
    const a = found(
      await this.db.attachment.findFirst({ where: { id, ownerId: u.id } }),
    );
    await this.allowed(u, a, true);
    check(
      (
        await this.db.attachment.updateMany({
          where: {
            id,
            kind: a.kind,
            resourceId: a.resourceId,
            status: { in: ["ready", "pending"] },
          },
          data: { status: "deleting" },
        })
      ).count,
    );
    await removeStoredFile(this.db, a);
    return { ok: true };
  }
}
