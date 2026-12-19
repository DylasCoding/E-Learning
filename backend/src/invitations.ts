import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { z } from "zod";
import { Me } from "./auth";
import { access } from "./classes";
import { Actor, check, Db, parse, Tx } from "./core";
import { workbook } from "./exports";
import { headings, rosterSheet } from "./roster-sheet";

const rows = z
  .array(
    z.strictObject({
      name: z.string().trim().max(160),
      contact: z.string().trim().max(254),
    }),
  )
  .min(1)
  .max(200);

async function review(tx: Tx, classId: string, input: unknown) {
  const items = parse(rows, input);
  const contacts = items.map(({ contact }) => contact.toLowerCase());
  const students = await tx.user.findMany({
    where: {
      role: "student",
      verified: true,
      OR: [
        { email: { in: contacts } },
        { phone: { in: contacts.filter((v) => /^0\d{9}$/.test(v)) } },
      ],
    },
    select: {
      id: true,
      email: true,
      phone: true,
      memberships: { where: { classId }, select: { status: true } },
    },
  });
  const seen = new Set<string>();
  return items.map(({ name, contact }, i) => {
    const key = contacts[i];
    const matches = students.filter((s) => s.email === key || s.phone === key);
    const student = matches.length === 1 ? matches[0] : undefined;
    const status = student?.memberships[0]?.status;
    let errorText = "";
    if (!z.email().safeParse(key).success && !/^0\d{9}$/.test(key))
      errorText = "Email hoặc SĐT không hợp lệ";
    else if (!student || (status && status !== "left" && status !== "rejected"))
      errorText = "Không thể mời. Kiểm tra tài khoản và trạng thái lớp.";
    else if (seen.has(student.id)) errorText = "Trùng sinh viên";
    else seen.add(student.id);
    return {
      name,
      contact,
      valid: !errorText,
      errorText,
      studentId: student?.id,
    };
  });
}

@Controller("classes/:id/invitations")
export class Invitations {
  constructor(private db: Db) {}

  @Get("template") async template(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Res() res: Response,
  ) {
    await access(this.db, u, classId, false, true);
    res
      .type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
      .attachment("Danh_sach.xlsx")
      .send(await workbook([headings]));
  }

  @Post("preview")
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 1024 * 1024, files: 1, fields: 0 },
    }),
  )
  async preview(
    @Me() u: Actor,
    @Param("id") classId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: unknown,
  ) {
    const cls = await access(this.db, u, classId, false, true);
    check(!cls.archived);
    if (file && !file.originalname.toLowerCase().endsWith(".xlsx"))
      throw new BadRequestException();
    const input = file ? await rosterSheet(file.buffer) : body;
    const result = await review(this.db, classId, input);
    return result.map(({ name, contact, valid, errorText }) => ({
      name,
      contact,
      valid,
      errorText,
    }));
  }

  @Post()
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  async invite(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Body() body: unknown,
  ) {
    return this.db.$transaction(async (tx) => {
      await access(tx, u, classId, true, true);
      const result = await review(tx, classId, body);
      check(
        result.every((r) => r.valid),
        "Danh sách cần kiểm tra lại.",
      );
      const ids = result.map((r) => r.studentId!);
      await tx.enrollment.updateMany({
        where: {
          classId,
          studentId: { in: ids },
          status: { in: ["left", "rejected"] },
        },
        data: { status: "invited" },
      });
      await tx.enrollment.createMany({
        data: ids.map((studentId) => ({
          classId,
          studentId,
          status: "invited",
        })),
        skipDuplicates: true,
      });
      return { invited: ids.length };
    });
  }
}
