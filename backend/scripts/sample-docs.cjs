// Adds sample PDF documents to every active class in the local nethoc_dev database.
// Each class gets a "Tài liệu tham khảo" chapter with PDF lessons, and every existing
// announcement gets a PDF attachment. The PDFs are real files stored like uploaded ones,
// so students can open and save them from the app.
// Usage (from backend): npm run docs     # safe to run again, it replaces its own documents
require('dotenv').config({ quiet: true });
const { PrismaClient } = require('@prisma/client');
const PDFDocument = require('pdfkit');
const { randomBytes } = require('node:crypto');
const { mkdir, writeFile, rm } = require('node:fs/promises');
const path = require('node:path');

const url = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV === 'production' || url.pathname !== '/nethoc_dev' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  throw Error('sample-docs only runs against a local nethoc_dev database');
if (process.env.S3_BUCKET) throw Error('sample-docs writes to local storage; unset S3_BUCKET');

const db = new PrismaClient();
// Same folder the API reads from (src/files.ts: dist/../.local/private). npm scripts run in backend/.
const storage = path.resolve(process.cwd(), '.local', 'private');
const CHAPTER = 'Tài liệu tham khảo';
const REQUEST_PREFIX = 'sample-doc-';
const ANNOUNCEMENT_PREFIX = 'sample-ann-';
const font = (weight) =>
  require.resolve(`@expo-google-fonts/inter/${weight}/Inter_${weight}.ttf`);

const DOCS = [
  {
    title: 'Đề cương học phần',
    file: 'De_cuong_hoc_phan.pdf',
    pages: (c) => [
      ['Thông tin chung', [
        `Học phần: ${c.name}`,
        `Mã lớp: ${c.code}`,
        `Môn: ${c.subject} · Học kỳ ${c.semester}`,
        'Số tín chỉ: 3 (2 lý thuyết, 1 thực hành)',
        'Hình thức: học trên lớp kết hợp học trực tuyến qua ứng dụng Nét Học.',
      ]],
      ['Mục tiêu học phần', [
        'Hiểu các khái niệm nền tảng và quy trình làm việc của học phần.',
        'Vận dụng kiến thức vào đồ án nhóm có sản phẩm thật.',
        'Rèn luyện kỹ năng trình bày, phản biện và làm việc nhóm.',
        'Biết tự đánh giá sản phẩm dựa trên tiêu chí rõ ràng.',
      ]],
      ['Đánh giá', [
        'Chuyên cần và bài tập nhỏ: 20%',
        'Kiểm tra giữa kỳ: 20%',
        'Đồ án nhóm: 30%',
        'Thi cuối kỳ: 30%',
        'Nộp trễ bị trừ 10% điểm mỗi ngày, tối đa 3 ngày.',
      ]],
    ],
  },
  {
    title: 'Slide bài giảng chương 1',
    file: 'Slide_chuong_1.pdf',
    pages: (c) => [
      ['Chương 1 · Giới thiệu', [`${c.name}`, 'Vì sao học phần này quan trọng?', 'Lộ trình 15 tuần học.']],
      ['Khái niệm chính', ['Người dùng là trung tâm của mọi quyết định.', 'Thiết kế là quá trình lặp: thử, đo, cải tiến.', 'Dữ liệu thật giúp tránh phỏng đoán.']],
      ['Quy trình 5 bước', ['1. Thấu cảm', '2. Định nghĩa vấn đề', '3. Tìm ý tưởng', '4. Làm mẫu thử', '5. Kiểm thử']],
      ['Ví dụ thực tế', ['Ứng dụng học trực tuyến: sinh viên hay quên hạn nộp.', 'Giải pháp: đưa bài tập sắp đến hạn lên trang chủ.', 'Kết quả: tỉ lệ nộp đúng hạn tăng rõ rệt.']],
      ['Bài tập về nhà', ['Chọn một ứng dụng bạn dùng hằng ngày.', 'Ghi lại 3 vấn đề trải nghiệm bạn gặp.', 'Đề xuất một cải tiến cho mỗi vấn đề.']],
    ],
  },
  {
    title: 'Hướng dẫn nộp bài tập',
    file: 'Huong_dan_nop_bai.pdf',
    pages: () => [
      ['Nộp bài trên ứng dụng', [
        'Mở bài tập trong tab Bài tập, bấm "Soạn bài làm".',
        'Nhập nội dung trả lời hoặc dán link Figma / Google Drive (https).',
        'Bài làm trên giấy: bấm "Chụp ảnh", chụp từng trang rồi bấm "Đính kèm vào bài làm".',
        'Kiểm tra lại các trang, sau đó bấm "Nộp bài" và xác nhận.',
      ]],
      ['Lưu ý khi chụp ảnh', [
        'Đặt trang giấy trên nền phẳng, đủ sáng, không bị bóng.',
        'Chụp thẳng góc, trang giấy nằm trọn trong khung.',
        'Dùng nút "Xoay 90°" nếu ảnh bị ngược chiều.',
        'Mỗi bài nộp tối đa 10 tệp.',
      ]],
    ],
  },
];

function renderPdf(doc, c) {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: 'A4', margin: 56, info: { Title: doc.title, Author: 'Nét Học' } });
    const chunks = [];
    pdf.on('data', (chunk) => chunks.push(chunk));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);
    pdf.registerFont('regular', font('400Regular'));
    pdf.registerFont('bold', font('700Bold'));
    const pages = doc.pages(c);
    pages.forEach(([heading, lines], i) => {
      if (i) pdf.addPage();
      pdf.rect(0, 0, pdf.page.width, 8).fill('#2563eb');
      pdf.font('regular').fontSize(10).fillColor('#64748b')
        .text(`${c.name} · ${doc.title}`, 56, 40);
      pdf.font('bold').fontSize(24).fillColor('#0f172a').text(heading, 56, 90);
      pdf.moveDown(1);
      pdf.font('regular').fontSize(14).fillColor('#1e293b');
      for (const line of lines) pdf.text(line, { lineGap: 6 }).moveDown(0.4);
      pdf.font('regular').fontSize(10).fillColor('#94a3b8')
        .text(`Trang ${i + 1} / ${pages.length}`, 56, pdf.page.height - 80, { align: 'center', width: pdf.page.width - 112 });
    });
    pdf.end();
  });
}

async function removePrevious(classId) {
  const chapter = await db.chapter.findUnique({ where: { classId_title: { classId, title: CHAPTER } }, include: { lessons: true } });
  if (!chapter) return;
  const lessonIds = chapter.lessons.map((l) => l.id);
  const files = await db.attachment.findMany({ where: { kind: 'lesson', resourceId: { in: lessonIds } } });
  for (const f of files) await rm(path.join(storage, f.objectKey), { force: true });
  const lessons = { lessonId: { in: lessonIds } };
  await db.$transaction([
    db.attachment.deleteMany({ where: { id: { in: files.map((f) => f.id) } } }),
    db.vote.deleteMany({ where: { answer: { question: lessons } } }),
    db.answer.deleteMany({ where: { question: lessons } }),
    db.question.deleteMany({ where: lessons }),
    db.note.deleteMany({ where: lessons }),
    db.progress.deleteMany({ where: lessons }),
    db.lesson.deleteMany({ where: { id: { in: lessonIds } } }),
    db.chapter.delete({ where: { id: chapter.id } }),
  ]);
}

/** Writes the bytes to private storage and records a ready attachment. */
async function store(bytes, data) {
  const objectKey = randomBytes(32).toString('hex');
  await writeFile(path.join(storage, objectKey), bytes);
  await db.attachment.create({
    data: { ...data, objectKey, mime: 'application/pdf', size: bytes.length, status: 'ready' },
  });
}

const slug = (title) =>
  title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'Tai_lieu';

async function attachToAnnouncements(c) {
  const previous = await db.attachment.findMany({
    where: { kind: 'announcement', requestId: { startsWith: ANNOUNCEMENT_PREFIX }, ownerId: c.lecturerId },
  });
  const posts = await db.announcement.findMany({ where: { classId: c.id }, orderBy: { publishAt: 'desc' } });
  const ids = new Set(posts.map((p) => p.id));
  for (const f of previous.filter((f) => ids.has(f.resourceId))) {
    await rm(path.join(storage, f.objectKey), { force: true });
    await db.attachment.delete({ where: { id: f.id } });
  }
  for (const post of posts) {
    const doc = {
      title: post.title,
      pages: () => [
        [post.title, post.content.split(/\n+/).filter(Boolean)],
        ['Việc cần làm', [
          'Đọc kỹ nội dung thông báo và tài liệu đính kèm.',
          'Chuẩn bị câu hỏi để trao đổi trong buổi học tới.',
          'Theo dõi ứng dụng Nét Học để nhận cập nhật mới.',
        ]],
      ],
    };
    await store(await renderPdf(doc, c), {
      ownerId: c.lecturerId, kind: 'announcement', resourceId: post.id,
      requestId: ANNOUNCEMENT_PREFIX + post.id, filename: `${slug(post.title)}.pdf`,
    });
  }
  return posts.length;
}

async function main() {
  await mkdir(storage, { recursive: true });
  const classes = await db.class.findMany({ where: { archived: false }, orderBy: { createdAt: 'asc' } });
  let count = 0, announcements = 0;
  for (const c of classes) {
    await removePrevious(c.id);
    const last = await db.lesson.aggregate({ where: { chapter: { classId: c.id } }, _max: { order: true } });
    const positions = await db.chapter.aggregate({ where: { classId: c.id }, _max: { position: true } });
    const chapter = await db.chapter.create({
      data: { classId: c.id, title: CHAPTER, position: (positions._max.position ?? -1) + 1 },
    });
    let order = last._max.order ?? 0;
    for (const doc of DOCS) {
      const bytes = await renderPdf(doc, c);
      const lesson = await db.lesson.create({
        data: {
          chapterId: chapter.id, title: doc.title, kind: 'pdf', order: ++order, notified: true,
          content: `Tài liệu PDF "${doc.title}" của học phần ${c.name}.`,
          publishAt: new Date(Date.now() - 86400000),
        },
      });
      await store(bytes, {
        ownerId: c.lecturerId, kind: 'lesson', resourceId: lesson.id,
        requestId: REQUEST_PREFIX + lesson.id, filename: doc.file,
      });
      count++;
    }
    announcements += await attachToAnnouncements(c);
  }
  console.log(`Added ${count} sample PDFs to ${classes.length} classes (chapter "${CHAPTER}") and a PDF to ${announcements} announcements.`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
