import { UnsupportedMediaTypeException } from "@nestjs/common";
import JSZip from "jszip";
import { SaxesParser } from "saxes";

export const docx =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// Support ordinary Word documents, excluding active content and embedded packages.
export async function validateDocx(bytes: Buffer) {
  try {
    if (bytes.readUInt32LE() !== 0x04034b50) throw Error();
    const zip = await JSZip.loadAsync(bytes);
    const parts = Object.values(zip.files);
    if (!zip.file("_rels/.rels") || parts.length > 500) throw Error();
    let remaining = 32 * 1024 * 1024;
    let document = false,
      type = false,
      main = false;
    for (const part of parts) {
      if (part.dir) continue;
      const name = part.name;
      if (
        part.unsafeOriginalName !== name ||
        /\\|:|(?:^|\/)(?:embeddings|activeX)\//i.test(name) ||
        !/\.(xml|rels|png|jpe?g|gif)$/i.test(name)
      )
        throw Error();
      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        const stream = part.nodeStream();
        stream
          .on("data", (data: Buffer) => {
            remaining -= data.length;
            if (remaining < 0) {
              stream.pause();
              reject(Error());
            } else if (/\.(xml|rels)$/i.test(name)) chunks.push(data);
          })
          .on("end", resolve)
          .on("error", reject)
          .resume();
      });
      if (!chunks.length) continue;
      const xml = new TextDecoder("utf-8", { fatal: true }).decode(
        Buffer.concat(chunks),
      );
      const parser = new SaxesParser();
      parser.on("doctype", () => {
        throw Error();
      });
      parser.on("opentag", ({ name: tag, attributes: a }) => {
        if (
          /(^|:)(altChunk|oleObject|object|control|instrText|fldSimple)$/i.test(
            tag,
          )
        )
          throw Error();
        if (
          a.TargetMode === "External" &&
          !(a.Type?.endsWith("/hyperlink") && /^https?:\/\//i.test(a.Target))
        )
          throw Error();
        if (/macroEnabled|vbaProject/i.test(a.ContentType ?? "")) throw Error();
        if (
          name === "[Content_Types].xml" &&
          tag === "Override" &&
          a.PartName === "/word/document.xml" &&
          a.ContentType === docx + ".main+xml"
        )
          type = true;
        if (
          name === "_rels/.rels" &&
          tag === "Relationship" &&
          a.Type?.endsWith("/officeDocument") &&
          /^\/?word\/document\.xml$/.test(a.Target)
        )
          main = true;
        if (
          name === "word/document.xml" &&
          tag === "w:document" &&
          a["xmlns:w"] ===
            "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
        )
          document = true;
      });
      parser.write(xml).close();
    }
    if (!type || !document || !main) throw Error();
    return docx;
  } catch {
    throw new UnsupportedMediaTypeException();
  }
}
