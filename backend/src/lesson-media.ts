import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import { createReadStream } from "node:fs";
import { open, readFile } from "node:fs/promises";
import { docx, validateDocx } from "./docx";

const invalid = () => {
  throw new UnsupportedMediaTypeException();
};

// Seek over media payloads. mvhd supplies the movie timescale and presentation duration.
async function movieDuration(path: string, size: number) {
  const handle = await open(path, "r");
  let media = false,
    seconds = 0,
    boxes = 0;
  try {
    async function scan(start: number, end: number, movie: boolean) {
      for (let pos = start; pos < end;) {
        if (++boxes > 8192 || end - pos < 8) invalid();
        const header = Buffer.alloc(48);
        const { bytesRead } = await handle.read(
          header,
          0,
          Math.min(48, end - pos),
          pos,
        );
        if (bytesRead < 8) invalid();
        let length = header.readUInt32BE(0);
        const type = header.toString("ascii", 4, 8);
        if (!pos && type !== "ftyp") invalid();
        const offset = length === 1 ? 16 : 8;
        if (length === 1) length = Number(header.readBigUInt64BE(8));
        else if (length === 0) length = end - pos;
        if (length < offset || pos + length > end || bytesRead < offset)
          invalid();
        if (!movie && type === "mdat" && length > offset) media = true;
        if (!movie && type === "moov")
          await scan(pos + offset, pos + length, true);
        if (movie && type === "mvhd") {
          const version = header[offset];
          const scaleOffset = offset + (version === 1 ? 20 : 12);
          const need = scaleOffset + (version === 1 ? 12 : 8);
          if (version > 1 || Math.min(bytesRead, length) < need) invalid();
          const scale = header.readUInt32BE(scaleOffset);
          const ticks =
            version === 1
              ? Number(header.readBigUInt64BE(scaleOffset + 4))
              : header.readUInt32BE(scaleOffset + 4);
          seconds = Math.ceil(ticks / scale);
        }
        pos += length;
      }
    }
    await scan(0, size, false);
    if (!media || !Number.isFinite(seconds) || seconds < 1 || seconds > 86400)
      invalid();
    return seconds;
  } finally {
    await handle.close();
  }
}

export async function inspectLessonFile(file: Express.Multer.File) {
  if (!file?.path || !file.size) throw new BadRequestException();
  const { mimetype: mime, path, size } = file;
  if (mime === "video/mp4")
    return { mime, durationSeconds: await movieDuration(path, size) };
  if (mime === docx) {
    // Same decompression and active-content policy as the announcement composer.
    if (size > 32 * 1024 * 1024) throw new PayloadTooLargeException();
    await validateDocx(await readFile(path));
    return { mime };
  }
  if (mime !== "application/pdf") invalid();
  let tail = "";
  for await (const chunk of createReadStream(path)) {
    const block = tail + chunk.toString("latin1");
    if (!tail && !block.startsWith("%PDF-")) invalid();
    if (/\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(block)) invalid();
    tail = block.slice(-1024);
  }
  if (!tail.includes("%%EOF")) invalid();
  return { mime };
}

function stamp(s: string) {
  const match = /^(?:(\d{1,2}):)?([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(s);
  if (!match) throw new BadRequestException("Mốc phụ đề không hợp lệ");
  return (
    Number(match[1] ?? 0) * 3600 +
    Number(match[2]) * 60 +
    Number(match[3]) +
    Number(match[4]) / 1000
  );
}
export function subtitles(input: string) {
  const blocks = input
    .trim()
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n+/);
  if (/^WEBVTT(?:\s|$)/.test(blocks[0])) blocks.shift();
  if (!blocks.length || blocks.length > 5000) throw new BadRequestException();
  let previous = -1;
  return blocks.map((block) => {
    const lines = block.split("\n");
    if (!lines[0].includes("-->")) lines.shift();
    const pair = lines.shift()?.match(/^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/);
    if (!pair) throw new BadRequestException("Phụ đề không hợp lệ");
    const start = stamp(pair[1]),
      end = stamp(pair[2]);
    const text = lines
      .join("\n")
      .replace(/<[^>]*>/g, "")
      .trim();
    if (
      start < previous ||
      end <= start ||
      end > 86400 ||
      !text ||
      text.length > 500 ||
      text.includes("-->")
    )
      throw new BadRequestException();
    previous = start;
    return { start, end, text };
  });
}
