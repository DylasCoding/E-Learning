// Real PostgreSQL records for repeatable layout comparisons. Delayed requests still use real API responses.
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { mkdirSync } = require('node:fs');
const { createRequire } = require('node:module');
const { chromium } = require('playwright-core');
const backend = createRequire(resolve('backend/package.json'));
process.env.NODE_ENV = 'test';
backend('dotenv').config({ path: 'backend/.env.test', quiet: true });
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.pathname, '/nethoc_test');
assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname));
assert.equal(process.env.WEB_ORIGIN, 'http://localhost:8081');
const { createApp } = backend('./dist/main');
const { Db, hash } = backend('./dist/core');
const express = backend('express');
const output = resolve('backend/.local/phase14/fixture');
const name = 'Thiết kế UI/UX căn bản';
const title = 'Tư duy thiết kế';
const questions = Array.from({ length: 20 }, (_, i) => ({
  type: 'single',
  prompt: 'Câu hỏi ' + (i + 1),
  options: ['A', 'B'],
  key: ['A'],
}));
questions[0] = {
  type: 'single',
  prompt: 'Bước đầu tiên trong quy trình tư duy thiết kế là gì?',
  options: ['Thấu cảm với người dùng', 'Xây dựng nguyên mẫu', 'Kiểm thử giải pháp'],
  key: ['Thấu cảm với người dùng'],
};
questions[1] = {
  type: 'multiple',
  prompt: 'Những cách nào giúp bạn thấu hiểu người dùng?',
  options: [
    'Phỏng vấn người dùng',
    'Chỉ dựa vào suy đoán cá nhân',
    'Quan sát hành vi thực tế',
    'Bỏ qua phản hồi',
  ],
  key: ['Phỏng vấn người dùng', 'Quan sát hành vi thực tế'],
};
questions[2] = {
  type: 'short',
  prompt: 'Hoàn thành khái niệm sau.',
  options: [],
  key: ['Thấu cảm'],
};
async function fixtures(db) {
  const passwordHash = await hash(process.env.SEED_PASSWORD);
  const [school] = await Promise.all(
    ['Đại học Việt – Hàn (VKU)', 'ĐH Bách khoa Đà Nẵng', 'Đại học Duy Tân'].map((name) => {
      const info = { city: 'Đà Nẵng', level: 'Đại học' };
      return db.school.upsert({ where: { name }, create: { name, ...info }, update: info });
    }),
  );
  async function person(tag, fullName, role = 'student') {
    const email = 'phase14-' + tag + '@test.invalid';
    const data = {
      email,
      fullName,
      role,
      verified: true,
      passwordHash,
      schoolId: school.id,
      ...(tag === 'teacher' ? { department: 'UI/UX' } : {}),
      ...(tag === 'student' ? { academicYear: 4, department: 'Thiết kế UX/UI · 23ITB' } : {}),
    };
    return db.user.upsert({ where: { email }, create: data, update: data });
  }
  const lecturer = await person('teacher', 'Lý Quỳnh Trân', 'lecturer');
  const empty = await person('empty', 'Minh Anh');
  const student = await person('student', 'Nguyễn Minh Anh');
  const names = ['Bùi Ngọc Anh', 'Đỗ Tuấn Anh', 'Hoàng Gia Bảo', 'Lê Khánh Chi', 'Nguyễn Thảo My'];
  const peers = await Promise.all(
    Array.from({ length: 31 }, (_, i) => person('peer' + i, names[i] ?? 'Trần Văn ' + i)),
  );
  const courses = [];
  for (const [i, label] of [
    name,
    'Figma từ con số 0',
    'Nghiên cứu người dùng',
    'Nhập môn thiết kế',
  ].entries()) {
    const code = 'VISUAL0' + i;
    const course = await db.class.upsert({
      where: { code },
      create: {
        name: label,
        code,
        lecturerId: lecturer.id,
        subject: 'Thiết kế',
        semester: i === 3 ? 'Học kỳ hè 2026' : 'Học kỳ I',
        archived: i === 3,
        createdAt: new Date(Date.UTC(2026, 8, 25 - i)),
      },
      update: {},
    });
    assert.equal(course.lecturerId, lecturer.id);
    await db.enrollment.createMany({
      data: (i ? [student] : [student, ...peers]).map((p) => ({
        classId: course.id,
        studentId: p.id,
        status: 'active',
      })),
      skipDuplicates: true,
    });
    courses.push(course);
  }
  const classId = courses[0].id;
  const rejected = await person('rejected', 'Minh Anh');
  for (const [user, status] of [
    [student, 'active'],
    [rejected, 'rejected'],
  ]) {
    const key = { classId, studentId: user.id };
    await db.enrollment.upsert({
      where: { classId_studentId: key },
      update: { status },
      create: { ...key, status },
    });
  }
  const post = 'Chuẩn bị cho buổi học tối nay';
  if (!(await db.announcement.findFirst({ where: { classId, title: post } }))) {
    await db.announcement.create({
      data: {
        classId,
        title: post,
        content:
          'Chúng ta sẽ thực hành 5 bước của tư duy thiết kế lúc 18:00. Các em đọc trước slide và chuẩn bị 3 câu hỏi phỏng vấn người dùng nhé.',
        pinned: true,
        publishAt: new Date('2026-10-14T08:30:00+07:00'),
        notified: true,
        comments: {
          create: [
            { content: 'Em đã đọc.', authorId: student.id },
            { content: 'Cảm ơn em.', authorId: lecturer.id },
          ],
        },
      },
    });
  }
  const announcement = await db.announcement.findFirstOrThrow({ where: { classId, title: post } });
  await db.announcement.update({
    where: { id: announcement.id },
    data: {
      content:
        'Chào cả lớp! Buổi học hôm nay diễn ra lúc 18:00–19:30 trên Google Meet.\n\nChúng ta sẽ thực hành 5 bước: thấu cảm, xác định vấn đề, lên ý tưởng, tạo mẫu và kiểm thử. Các em đọc trước slide trang 1–6, chọn một ứng dụng quen thuộc và chuẩn bị 3 câu hỏi phỏng vấn.',
      reminder: 'Vào trước 5 phút, dùng tên thật và bật micro khi phát biểu.',
    },
  });
  const sessions = [];
  for (const [i, minutes] of [120, -10, -110].entries()) {
    const id = 'a765ea14-5da2-41ce-a9b6-9c630000000' + i;
    const existing = await db.meeting.findUnique({ where: { id } });
    if (existing) assert.equal(existing.classId, classId);
    const start = Date.now() + minutes * 60000;
    const data = {
      classId,
      title,
      // Synthetic display value. The browser test never opens an external meeting.
      meetingUrl: 'https://meet.google.com/net-hoc',
      startsAt: new Date(start),
      endsAt: new Date(start + 5400000),
      agenda:
        'Từ thấu cảm đến ý tưởng\n18:00 · Ôn lại nghiên cứu người dùng\n18:15 · Thực hành 5 bước tư duy thiết kế\n19:00 · Thảo luận nhóm và nhận xét\n19:20 · Hỏi đáp, hướng dẫn bài tập',
    };
    sessions.push(
      await db.meeting.upsert({ where: { id }, create: { id, ...data }, update: data }),
    );
  }
  async function task(label, closed = false) {
    const prior = await db.assignment.findFirst({ where: { classId, title: label } });
    const data = {
      classId,
      title: label,
      kind: 'quiz',
      instructions: '• Gồm câu một đáp án, nhiều đáp án và điền từ.',
      questions,
      opensAt: new Date('2026-10-15T08:00:00+07:00'),
      dueAt: closed ? new Date('2026-10-15T22:00:00+07:00') : new Date(Date.now() + 86400000),
      late: false,
      resubmit: false,
      published: true,
      duration: 25,
      attemptsAllowed: 1,
      released: false,
      showKeys: false,
    };
    return prior
      ? db.assignment.update({ where: { id: prior.id }, data })
      : db.assignment.create({ data });
  }
  const active = await task(title);
  await task('Nghiên cứu người dùng');
  const closed = await task('Kiểm tra · ' + title, true);
  const key = { assignmentId: active.id, studentId: student.id, number: 1 };
  const state = {
    snapshot: questions,
    answers: questions.map((q, i) => ([11, 18].includes(i) ? [] : q.key)),
    startedAt: new Date(Date.now() - 100000),
    expiresAt: new Date(Date.now() + 1400000),
    finishedAt: null,
    score: null,
  };
  const attempt = await db.attempt.upsert({
    where: { assignmentId_studentId_number: key },
    create: { ...key, ...state },
    update: state,
  });
  return {
    lecturer,
    student,
    empty,
    rejected,
    closed,
    attempt,
    sessions,
    announcement,
    course: courses[0],
  };
}

async function main() {
  mkdirSync(output, { recursive: true });
  const app = await createApp();
  const server = express()
    .use(express.static('dist'))
    .use((_, res) => res.sendFile(resolve('dist/index.html')))
    .listen(8081, '127.0.0.1');
  let browser;
  try {
    await app.listen(3049, '127.0.0.1');
    const fixture = await fixtures(app.get(Db));
    browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    const base = process.env.WEB_ORIGIN;
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      timezoneId: 'Asia/Ho_Chi_Minh',
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const exact = (t) =>
      page.getByText(t, { exact: true }).and(page.locator(':not([inert] *)')).last();
    const button = (name) =>
      page
        .getByRole('button', { name, exact: true })
        .and(page.locator(':not([inert] *)'))
        .last()
        .click();
    async function capture(id, heading) {
      if (heading) await exact(heading).waitFor();
      await page.evaluate(async () => {
        document.activeElement?.blur();
        await document.fonts.ready;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
      await page.screenshot({ path: resolve(output, id + '-current.png'), animations: 'disabled' });
      console.log('Rendered', id);
    }
    async function login(user) {
      await page.goto(base + '/login');
      await page.getByLabel('Email', { exact: true }).fill(user.email);
      await page.locator('input[type=password]').fill(process.env.SEED_PASSWORD);
      await exact('Đăng nhập').click();
      await page.waitForURL((url) => url.pathname === '/');
      await page
        .getByText(/^Chào mừng trở lại,/)
        .first()
        .waitFor({ state: 'hidden' });
    }
    async function duringLoad(pattern, start, id, label) {
      let release;
      const pending = new Promise((resolve) => {
        release = resolve;
      });
      await page.route(
        pattern,
        async (route) => {
          await pending;
          await route.continue();
        },
        { times: 1 },
      );
      try {
        await start();
        await capture(id, label);
      } finally {
        release();
      }
    }
    const codeField = page.getByRole('textbox', { name: 'Mã lớp', exact: true });
    const enterCode = (code) => codeField.fill(code);
    const materialIds = await app.get(Db).attachment.findMany({
      where: {
        kind: 'meeting',
        status: 'ready',
        resourceId: { in: fixture.sessions.map((m) => m.id) },
      },
      select: { resourceId: true },
    });
    const postFile = await app.get(Db).attachment.findFirst({
      where: { kind: 'announcement', resourceId: fixture.announcement.id, status: 'ready' },
    });
    if (!postFile || new Set(materialIds.map((m) => m.resourceId)).size < fixture.sessions.length) {
      await login(fixture.lecturer);
      const PDFDocument = backend('pdfkit');
      const pdf = new PDFDocument();
      const chunks = [];
      pdf.on('data', (data) => chunks.push(data));
      const done = new Promise((resolve) => pdf.on('end', resolve));
      pdf.text('Design thinking - preparation');
      pdf.end();
      await done;
      async function attach(index) {
        const pick = page.waitForEvent('filechooser');
        await page.getByRole('button', { name: 'Đính kèm tệp', exact: true }).nth(index).click();
        const upload = page.waitForResponse(
          (r) => r.request().method() === 'POST' && r.url().endsWith('/bytes'),
        );
        await (
          await pick
        ).setFiles({
          name: 'Tu_duy_thiet_ke.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.concat(chunks),
        });
        assert.equal((await upload).status(), 201);
      }
      if (!postFile) {
        await page.goto(base + '/class/' + fixture.course.id);
        await exact('Đã ghim · ' + fixture.announcement.title).click();
        await attach(0);
        await page
          .getByText(/^application\/pdf · /)
          .first()
          .waitFor();
      }
      await page.goto(base + '/class/attendance/' + fixture.course.id);
      for (const [index, meeting] of fixture.sessions.entries()) {
        if (materialIds.some((m) => m.resourceId === meeting.id)) continue;
        // Upload buttons turn into cancel actions while saving. Wait for all three rows.
        await page.getByRole('button', { name: 'Đính kèm tệp', exact: true })
          .nth(fixture.sessions.length - 1).waitFor();
        await attach(index);
        assert.ok(await app.get(Db).attachment.findFirst({
          where: { kind: 'meeting', status: 'ready', resourceId: meeting.id },
        }));
      }
      await page.context().clearCookies();
    }
    await login(fixture.student);
    await duringLoad(
      '**/v1/home',
      () => page.goto(base + '/'),
      'F013-loading',
      'Đang tải lịch học của bạn',
    );
    await capture('F013', 'THỜI GIAN HỌC HÔM NAY');
    await page.goto(base + '/profile');
    await capture('F094', 'Năm 4 · Thiết kế UX/UI · 23ITB');
    await page.goto(base + '/classes');
    await exact('Đã lưu trữ (1)').waitFor();
    await capture('F014', '2 bài tập chưa làm');
    await exact('Đã lưu trữ (1)').click();
    await capture('F014-archived', 'Xem tài liệu đã lưu →');
    await exact('Đang học (3)').click();
    await duringLoad(
      '**/v1/classes/*/announcements?*',
      () => exact(name).click(),
      'F016-loading',
      'Đang tải bài đăng',
    );
    await capture('F016', 'Chuẩn bị cho buổi học tối nay');
    await exact('Thành viên').click();
    await capture('F018', 'Bạn · Sinh viên');
    await page.goto(base + '/class/announcement/' + fixture.announcement.id);
    await exact('Lưu ý khi vào lớp').waitFor();
    await capture('F017', 'Tu_duy_thiet_ke.pdf');
    await exact('Tu_duy_thiet_ke.pdf').click();
    await page.locator('iframe[title="PDF"]').waitFor();
    for (const [i, label] of ['Sắp diễn ra', 'Đang diễn ra', 'Đã kết thúc'].entries()) {
      await page.goto(base + '/class/session/' + fixture.sessions[i].id);
      await exact(label).waitFor();
      await exact('Tu_duy_thiet_ke.pdf').waitFor();
      if (i < 2) {
        const join = page.getByRole('button', { name: /^Vào lớp online/ });
        assert.equal(await join.isEnabled(), i === 1);
      }
      await capture(['F020', 'F020-live', 'F020-ended'][i], 'Từ thấu cảm đến ý tưởng');
      await exact(i === 2 ? 'Xem lại bài học →' : 'Bài học của lớp').waitFor();
    }
    await page.goto(base + '/class/join');
    await enterCode('UI');
    await button('Quét mã QR');
    await capture('F015-qr', 'Đưa mã QR vào giữa khung');
    await button('Nhập mã thủ công');
    assert.equal(await codeField.inputValue(), 'UI');
    await enterCode('UIX000');
    await capture('F015-invalid', 'Không tìm thấy lớp');
    await button('Kiểm tra lại mã');
    await enterCode(fixture.course.code);
    await capture('F015-joined', 'Bạn đã tham gia lớp này');
    await button('Vào lớp học ngay');
    await exact('Chuẩn bị cho buổi học tối nay').waitFor();
    await page.goto(base + '/assignments/quiz/' + fixture.closed.id);
    await capture('F037-closed', 'Bài kiểm tra đã đóng');
    await page.goto(base + '/assignments/quiz/take/' + fixture.attempt.id);
    await exact(questions[0].prompt).waitFor();
    await button('Câu tiếp theo →');
    await button(questions[1].key[0]);
    await button(questions[1].key[1]);
    await capture('F039', questions[1].prompt);
    await button(questions[1].key[0]);
    await button(questions[1].key[1]);
    await button('Câu tiếp theo →');
    await capture('F040', questions[2].prompt);
    await button('Câu tiếp theo →');
    await button('Đánh dấu xem lại');
    await button('Danh sách câu hỏi');
    await button('Câu 9');
    await button('Đánh dấu xem lại');
    await button('Danh sách câu hỏi');
    await page
      .getByText('Đã đánh dấu xem lại câu này', { exact: true })
      .first()
      .waitFor({ state: 'hidden' });
    await capture('F041', '18 / 20 câu');
    await page.goto(base + '/class/' + fixture.course.id);
    await exact('Chuẩn bị cho buổi học tối nay').waitFor();
    await button('Tùy chọn lớp học');
    await capture('F022', 'Rời lớp học này?');
    await button('Rời lớp');
    await exact('Đang học (2)').waitFor();
    await page
      .getByText(/^Đã rời khỏi lớp /)
      .first()
      .waitFor({ state: 'hidden' });
    await capture('F014-left', 'Figma từ con số 0');
    await page.context().clearCookies();
    await login(fixture.rejected);
    await page.goto(base + '/class/join');
    await enterCode(fixture.course.code);
    await capture('F015-rejected', 'Yêu cầu bị từ chối');
    await button('Thử mã lớp khác');
    assert.equal(await codeField.inputValue(), '');
    await page.context().clearCookies();
    await login(fixture.lecturer);
    await page.goto(base + '/guide');
    for (const [i, text] of [
      'Tạo lớp học đầu tiên',
      'Giao bài cho sinh viên',
      'Chấm bài và nhận xét',
    ].entries()) {
      await capture('F010-' + (i + 1), text);
      if (i < 2) await button('Tiếp');
    }
    await button('Bắt đầu');
    await page.waitForURL((url) => url.pathname === '/');
    await page.goto(base + '/role');
    await exact('Tôi là Giảng viên').click();
    await capture('F005-lecturer', 'Tôi là Giảng viên');
    await exact('Tiếp tục').click();
    await button('Tỉnh / Thành phố');
    await button('Đà Nẵng');
    await button('Bậc đào tạo');
    await button('Đại học');
    await page.getByLabel('Tìm trường', { exact: true }).fill('Đại học');
    await exact('Đại học Việt – Hàn (VKU)').click();
    await capture('F006-lecturer', 'Trường của bạn');
    await button('Tiếp tục');
    await capture('F012', 'Hồ sơ giảng viên');
    const teacherName = page.getByLabel('Họ và tên', { exact: true });
    await teacherName.fill('');
    await button('Lưu');
    await capture('F012-error', 'Vui lòng nhập họ và tên.');
    await teacherName.fill(fixture.lecturer.fullName);
    await button('Lưu');
    await capture('F007-lecturer', 'Nhắc bạn đúng lúc');
    await button('Để sau');
    await capture('F008-lecturer', 'Ảnh, QR & tệp');
    await page.context().clearCookies();
    await login(fixture.empty);
    await capture('F013-empty', 'Bạn chưa tham gia lớp nào');
    await button('Đóng hướng dẫn');
    assert.equal(await exact('Bắt đầu ngay hôm nay').count(), 0);
    await button('+ Tham gia lớp');
    await exact('Vào lớp, bắt đầu học.').waitFor();
    await page.goto(base + '/classes');
    await capture('F014-empty', 'Chưa có lớp học');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.close();
    await app.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
