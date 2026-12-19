import { BadRequestException } from "@nestjs/common";
import JSZip from "jszip";
import { SaxesParser } from "saxes";

export const headings = ["Họ tên", "Email/SĐT"];

// Only read the two data sources used by the template. Cap inflated XML as it streams.
async function xml(entry: JSZip.JSZipObject) {
  const chunks: Buffer[] = [];
  let size = 0;
  await new Promise<void>((resolve, reject) => {
    const stream = entry.nodeStream();
    stream
      .on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 2 * 1024 * 1024) {
          stream.pause();
          reject(new Error("Worksheet too large"));
        } else {
          chunks.push(chunk);
        }
      })
      .on("end", resolve)
      .on("error", reject)
      .resume();
  });
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Buffer.concat(chunks),
  );
}

function table(source: string, shared?: string[]) {
  const rows: string[][] = [];
  const parser = new SaxesParser();
  const rowTag = shared ? "row" : "si";
  let depth = 0;
  let row: string[] | undefined;
  let value = "",
    type = "",
    read = false,
    column = 0;
  parser.on("doctype", () => {
    throw Error();
  });
  parser.on("opentag", ({ name, attributes }) => {
    if (++depth > 40 || name === "f") throw Error();
    if (name === rowTag) {
      if (row || rows.length >= (shared ? 201 : 2000)) throw Error();
      row = [];
      value = "";
    }
    if (!row) return;
    if (name === "c") {
      const ref = attributes.r?.match(/^([A-Z]+)\d+$/)?.[1];
      column = ref ? ["A", "B"].indexOf(ref) : row.length;
      type = attributes.t || "";
      value = "";
    }
    if (name === "t" || name === "v") read = true;
  });
  parser.on("text", (text) => {
    if (read) value += text;
  });
  parser.on("closetag", ({ name }) => {
    depth--;
    if (name === "t" || name === "v") read = false;
    if (!row) return;
    if (name === "c" && shared) {
      if (column < 0 || column > 1) {
        if (value.trim()) throw Error();
        return;
      }
      if (row[column] !== undefined) throw Error();
      if (type === "s") {
        if (!/^\d+$/.test(value) || shared[Number(value)] === undefined)
          throw Error();
        value = shared[Number(value)];
      }
      row[column] = value.trim();
    }
    if (name === rowTag) {
      rows.push(shared ? row : [value]);
      row = undefined;
    }
  });
  parser.write(source).close();
  return rows;
}

export async function rosterSheet(file: Buffer) {
  try {
    const zip = await JSZip.loadAsync(file);
    const sheet = zip.file("xl/worksheets/sheet1.xml");
    if (
      !sheet ||
      Object.keys(zip.files).length > 100 ||
      zip.file(/^xl\/worksheets\/sheet\d+\.xml$/).length !== 1 ||
      zip.file("xl/vbaProject.bin")
    )
      throw Error();
    const strings = zip.file("xl/sharedStrings.xml");
    const shared = strings ? table(await xml(strings)).map((r) => r[0]) : [];
    const [header, ...rows] = table(await xml(sheet), shared);
    if (headings.some((title, i) => header?.[i] !== title)) throw Error();
    return rows
      .filter((row) => row.some(Boolean))
      .map(([name = "", contact = ""]) => ({ name, contact }));
  } catch {
    throw new BadRequestException(
      "Dùng file mẫu .xlsx tối đa 200 dòng, không có công thức.",
    );
  }
}
