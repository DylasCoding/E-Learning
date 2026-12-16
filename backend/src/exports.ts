import { Controller, Get, Param, Query, Res } from "@nestjs/common";
import { Response } from "express";
import PDFDocument from "pdfkit";
import JSZip from "jszip";
import { z } from "zod";
import { Actor, Db, requireRole, parse, date } from "./core";
import { Me } from "./auth";
import { report } from "./learning";

type Table = (string | number)[][];
const escape = (value: string) =>
  value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export async function workbook(rows: Table) {
  const zip = new JSZip();
  const ns = "http://schemas.openxmlformats.org/";
  const sheet = ns + "spreadsheetml/2006/main";
  const rel = ns + "officeDocument/2006/relationships";
  const relation = (type: string, target: string) =>
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships"><Relationship Id="rId1" Type="' +
    rel +
    "/" +
    type +
    '" Target="' +
    target +
    '"/></Relationships>';
  zip.file(
    "[Content_Types].xml",
    '<Types xmlns="' +
      ns +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
  );
  zip.file("_rels/.rels", relation("officeDocument", "xl/workbook.xml"));
  zip.file(
    "xl/_rels/workbook.xml.rels",
    relation("worksheet", "worksheets/sheet1.xml"),
  );
  zip.file(
    "xl/workbook.xml",
    '<workbook xmlns="' +
      sheet +
      '" xmlns:r="' +
      rel +
      '"><sheets><sheet name="Nét Học" sheetId="1" r:id="rId1"/></sheets></workbook>',
  );
  const body = rows
    .map(
      (r, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        r
          .map((v) =>
            typeof v === "number"
              ? "<c><v>" + v + "</v></c>"
              : '<c t="inlineStr"><is><t>' + escape(v) + "</t></is></c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  zip.file(
    "xl/worksheets/sheet1.xml",
    '<worksheet xmlns="' +
      sheet +
      '"><cols><col min="1" max="8" width="24" customWidth="1"/></cols><sheetData>' +
      body +
      "</sheetData></worksheet>",
  );
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
@Controller()
export class Exports {
  constructor(private db: Db) {}
  @Get("classes/:id/export/:format") async export(
    @Me() u: Actor,
    @Param("id") classId: string,
    @Param("format") extension: string,
    @Query() q: unknown,
    @Res() res: Response,
  ) {
    requireRole(u, "lecturer");
    const type = parse(z.enum(["pdf", "xlsx"]), extension);
    const { sections, ...period } = parse(
      z.strictObject({
        from: date.optional(),
        to: date.optional(),
        sections: z
          .string()
          .refine((s) => {
            const parts = s.split(",");
            return (
              new Set(parts).size === parts.length &&
              parts.every((p) =>
                ["grades", "attendance", "submissions"].includes(p),
              )
            );
          })
          .default("grades,attendance,submissions"),
      }),
      q,
    );
    const included = new Set(sections.split(","));
    const columns = [
      ["Sinh viên"],
      ...(included.has("grades") ? ["Điểm TB"] : []),
      ...(included.has("submissions") ? ["Đã nộp"] : []),
      ...(included.has("attendance")
        ? ["Có mặt", "Trễ", "Vắng", "Có phép"]
        : []),
      "Đã học",
    ].flat();
    const table: Table = [columns];
    let label = "";
    for (let skip = 0; ; skip += 100) {
      const batch = await report(
        this.db,
        u,
        classId,
        {
          ...period,
          skip,
          take: 100,
        },
        true,
      );
      label = batch.className;
      for (const row of batch.rows)
        table.push([
          row.student.fullName,
          ...(included.has("grades")
            ? [row.average === null ? "—" : Number(row.average.toFixed(2))]
            : []),
          ...(included.has("submissions")
            ? [row.grades.filter((g) => g.submitted).length]
            : []),
          ...(included.has("attendance")
            ? [
                row.counts.present,
                row.counts.late,
                row.counts.absent,
                row.counts.excused,
              ]
            : []),
          row.completed,
        ]);
      if (skip + 100 >= batch.total) break;
    }
    res.set(
      "Content-Disposition",
      'attachment; filename="nethoc-report.' + type + '"',
    );
    if (type === "xlsx") {
      res
        .type(
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        .end(await workbook([[label], ...table]));
      return;
    }
    const doc = new PDFDocument({ size: "A4", margin: 42 });
    doc.font(
      require.resolve("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    );
    res.type("application/pdf");
    doc.pipe(res);
    doc
      .fontSize(18)
      .fillColor("#2563eb")
      .text("Nét Học · " + label)
      .moveDown();
    const positions = [42, 202, 258, 311, 366, 410, 454, 506];
    table.forEach((row, i) => {
      if (doc.y > 740) doc.addPage();
      const y = doc.y;
      doc.fontSize(9).fillColor(i ? "#0f172a" : "#2563eb");
      row.forEach((v, j) =>
        doc.text(String(v), positions[j], y, {
          width: j ? 50 : 153,
          height: 28,
          ellipsis: true,
        }),
      );
      doc.y = y + 32;
    });
    doc.end();
  }
}
