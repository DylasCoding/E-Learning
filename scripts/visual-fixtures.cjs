// Real PostgreSQL records for repeatable layout comparisons. No API responses are intercepted.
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
  return { lecturer, student, empty, closed, attempt };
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
    const button = (name) => page.getByRole('button', { name, exact: true }).last().click();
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
    await login(fixture.student);
    await page.goto(base + '/profile');
    await capture('F094', 'Năm 4 · Thiết kế UX/UI · 23ITB');
    await page.goto(base + '/classes');
    await exact('Đã lưu trữ (1)').waitFor();
    await capture('F014', '2 bài tập chưa làm');
    await exact('Đã lưu trữ (1)').click();
    await capture('F014-archived', 'Xem tài liệu đã lưu →');
    await exact('Đang học (3)').click();
    await exact(name).click();
    await capture('F016', 'Chuẩn bị cho buổi học tối nay');
    await exact('Thành viên').click();
    await capture('F018', 'Bạn · Sinh viên');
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
