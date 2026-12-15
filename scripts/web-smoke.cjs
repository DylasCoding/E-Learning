const { chromium } = require('playwright-core');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const express = require('../backend/node_modules/express');
process.env.NODE_ENV = 'test';
require('../backend/node_modules/dotenv').config({ path: 'backend/.env.test', quiet: true });
assert.equal(new URL(process.env.DATABASE_URL).pathname, '/nethoc_test');
const { createApp } = require('../backend/dist/main');
const base = process.env.WEB_ORIGIN;
assert.equal(base, 'http://localhost:8081');
async function main() {
  const app = await createApp();
  await app.listen(3049, '127.0.0.1');
  const server = express()
    .use(express.static('dist'))
    .use((_, res) => res.sendFile(resolve('dist/index.html')))
    .listen(8081, '127.0.0.1');
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
    async function open(account) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(12000);
      page.on('pageerror', (e) => {
        errors.push(e.message);
        console.error(e.message.slice(0, 400));
      });
      page.on('response', (r) => {
        if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
      });
      await page.goto(base + '/login');
      await page
        .locator('input')
        .first()
        .fill(account + '@test.invalid');
      await page.locator('input[type=password]').fill(process.env.SEED_PASSWORD);
      await page.getByText('Đăng nhập', { exact: true }).last().click();
      await page
        .getByText(account === 'x' ? 'Tài khoản' : 'Cá nhân', { exact: true })
        .first()
        .waitFor();
      await page
        .getByText(account === 'x' ? 'Tài khoản' : 'Cá nhân', { exact: true })
        .first()
        .click();
      await page
        .getByText('Demo ' + account.toUpperCase(), { exact: true })
        .first()
        .waitFor();
      await page.reload();
      await page
        .getByText('Demo ' + account.toUpperCase(), { exact: true })
        .first()
        .waitFor();
      assert.equal(new URL(page.url()).pathname, '/profile');
      console.log(account, 'profile restored');
      return page;
    }
    const x = await open('x'),
      a = await open('a');
    assert.notEqual(x.context(), a.context());
    const click = (p, text) =>
      p.getByText(text, { exact: true }).and(p.locator(':not([inert] *)')).last().click();
    const fill = (p, field, value) => p.getByPlaceholder(field, { exact: true }).fill(value);
    const title = 'Studio ' + Date.now();
    await click(x, 'Lớp học');
    await click(x, 'Tạo lớp học');
    await fill(x, 'Tên lớp', title);
    await fill(x, 'Môn học', 'Web');
    await fill(x, 'Học kỳ', 'HK1');
    await click(x, 'Tạo lớp');
    const code = (await x.getByText(/^Mã lớp · /).innerText()).split(' · ')[1];
    await click(a, 'Lớp học');
    await click(a, 'Tham gia lớp');
    await fill(a, 'Mã lớp', code);
    await click(a, 'Gửi yêu cầu');
    await a.getByText(/Đã gửi yêu cầu/).waitFor();
    await click(x, 'Quản lý sinh viên');
    await click(x, 'Duyệt');
    await x.getByText('Duyệt', { exact: true }).waitFor({ state: 'detached' });
    await a.goto(base + '/classes');
    await click(a, title);
    await a.getByText('Thành viên', { exact: true }).waitFor();
    await a.reload();
    await a.getByText('Thành viên', { exact: true }).waitFor();
    console.log('G1 approved and reloaded');
    const cid = new URL(a.url()).pathname.split('/').pop();
    const space = base + '/class/' + cid;
    await x.goto(space);
    await click(x, 'Đăng thông báo');
    await fill(x, 'Tiêu đề', 'Welcome');
    await fill(x, 'Nội dung', 'Hello class');
    await click(x, 'Đăng');
    await x.getByText('Welcome', { exact: true }).waitFor();
    await click(x, 'Bài học');
    await click(x, 'Tạo bài giảng');
    await fill(x, 'Chương', 'First');
    await fill(x, 'Tên bài học', 'Intro');
    await fill(x, 'Nội dung', 'A real lesson');
    await click(x, 'Đăng bài');
    await x.getByText('Intro', { exact: true }).waitFor();
    await click(x, 'Intro');
    const pick = x.waitForEvent('filechooser');
    await click(x, 'Đính kèm tệp');
    await (await pick).setFiles('assets/images/favicon.png');
    await x.getByText(/^image\/png · /).waitFor();
    await a.reload();
    await a.getByText('Welcome', { exact: true }).waitFor();
    await click(a, 'Bài học');
    await click(a, 'Intro');
    const imageRequest = a.waitForResponse((r) => r.url().includes('/raw?ticket='));
    await a.getByText(/^image\/png · /).click();
    assert.equal((await imageRequest).status(), 200);
    await a.waitForFunction(() =>
      Array.from(document.images).some((img) => img.src.startsWith('blob:') && img.naturalWidth > 0),
    );
    await click(a, 'Đánh dấu đã học');
    await a.getByRole('button', { name: 'Đã học', exact: true }).waitFor();
    console.log('content published and completed');
    await x.goto(space);
    await click(x, 'Bài tập của lớp');
    await click(x, 'Tạo bài tự luận');
    await fill(x, 'Tên bài', title + ' essay');
    await fill(x, 'Yêu cầu', 'Explain');
    await x
      .getByPlaceholder('YYYY-MM-DDTHH:mm')
      .last()
      .fill(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
    await click(x, 'Giao bài');
    await x.getByText('Đã nộp · 0', { exact: true }).waitFor();
    await a.goto(base + '/assignments');
    await click(a, title + ' essay');
    await fill(a, 'Bài làm', 'Student essay');
    await click(a, 'Nộp bài');
    await a.getByText('Student essay', { exact: true }).waitFor();
    await x.reload();
    await fill(x, 'Điểm', '8');
    await fill(x, 'Nhận xét', 'Feedback');
    await click(x, 'Lưu điểm');
    await click(x, 'Công bố điểm');
    await x.getByText('Điểm · 8/10', { exact: true }).waitFor();
    await a.reload();
    await a.getByText('Feedback', { exact: true }).waitFor();
    console.log('essay submitted graded and published');
    const stamp = (hours) => new Date(Date.now() + hours * 3600000).toISOString().slice(0, 16);
    const button = (p, name) => p.getByRole('button', { name, exact: true }).last().click();
    await x.goto(space);
    await click(x, 'Bài tập của lớp');
    await click(x, 'Tạo bài kiểm tra');
    await fill(x, 'Tên bài', title + ' quiz');
    await fill(x, 'Yêu cầu', 'Select one');
    await x.getByPlaceholder('YYYY-MM-DDTHH:mm').last().fill(stamp(24));
    await fill(x, 'Câu hỏi', 'Pick a letter');
    await fill(x, 'Lựa chọn', 'A|B');
    await fill(x, 'Đáp án', 'A');
    await button(x, 'Lưu và thêm câu');
    await x.getByText(/Xóa câu 1/).waitFor();
    await button(x, 'Giao bài');
    await x.getByText('Công bố kết quả', { exact: true }).waitFor();
    await a.goto(base + '/assignments');
    await click(a, title + ' quiz');
    await button(a, 'Vào làm bài');
    await button(a, 'A');
    await button(a, 'Nộp bài kiểm tra');
    await a.getByText('Chờ công bố', { exact: true }).last().waitFor();
    await button(x, 'Công bố kết quả');
    await x.getByText('Công bố kết quả', { exact: true }).waitFor({ state: 'detached' });
    await a.reload();
    await a.getByText('10/10', { exact: true }).waitFor();
    console.log('quiz graded and released');
    await x.goto(space);
    await button(x, 'Điểm danh');
    await fill(x, 'Tên buổi học', 'Session');
    await x.getByPlaceholder('YYYY-MM-DDTHH:mm').first().fill(stamp(8));
    await x.getByPlaceholder('YYYY-MM-DDTHH:mm').last().fill(stamp(9));
    await button(x, 'Tạo buổi học');
    await button(x, 'Demo A · Chưa chọn');
    await button(x, 'Demo A · Có mặt');
    await button(x, 'Demo A · Trễ');
    await button(x, 'Lưu điểm danh');
    await x.getByText('Đã lưu điểm danh', { exact: true }).waitFor();
    await a.goto(space);
    await button(a, 'Điểm danh');
    await fill(a, 'Lý do nghỉ', 'Medical');
    await button(a, 'Gửi đơn xin nghỉ');
    await a.getByText(/Medical · Chờ duyệt/).waitFor();
    await x.reload();
    await button(x, 'Duyệt nghỉ');
    await x.getByText(/Medical · Đã duyệt/).waitFor();
    await a.reload();
    await a.getByText('Có phép', { exact: true }).waitFor();
    await x.goto(space);
    await button(x, 'Báo cáo lớp');
    await x.getByText(/Trung bình · 9.00/).waitFor();
    const download = x.waitForEvent('download');
    await button(x, 'Xuất Excel');
    assert.equal((await download).suggestedFilename(), 'nethoc-report.xlsx');
    console.log('attendance leave and report verified');
    for (const p of [a, x]) {
      await p.goto(space);
      await button(p, 'Bài học');
      await click(p, 'Intro');
      await button(p, 'Hỏi đáp');
      if (p === a) {
        await fill(p, 'Đặt câu hỏi', 'Which chapter?');
        await button(p, 'Đặt câu hỏi');
        await p.getByText('Which chapter?', { exact: true }).waitFor();
      } else {
        await fill(p, 'Trả lời', 'First chapter');
        await button(p, 'Trả lời');
        await button(p, 'Chọn đáp án');
        await p.getByText(/Đáp án đúng/).waitFor();
      }
    }
    await a.reload();
    await a.getByText('First chapter', { exact: true }).waitFor();
    await a.goto(base + '/calendar/month');
    await fill(a, 'Sự kiện', title);
    await a.getByPlaceholder('YYYY-MM-DDTHH:mm').first().fill(stamp(7));
    await a.getByPlaceholder('YYYY-MM-DDTHH:mm').last().fill(stamp(8));
    await button(a, 'Lưu sự kiện');
    await a.getByText(title, { exact: true }).and(a.locator(':not([inert] *)')).first().waitFor();
    for (const p of [a, x]) {
      await p.goto(base + '/messages');
      await button(p, title);
      await button(p, 'Chat nhóm lớp');
      if (p === a) {
        await fill(p, 'Nhập tin nhắn', 'Group hello');
        await button(p, 'Gửi');
      }
      await p.getByText('Group hello', { exact: true }).last().waitFor();
    }
    await x.goto(base + '/notifications');
    await x
      .getByText(/Tin nhắn mới/)
      .first()
      .waitFor();
    console.log('G2 Q&A calendar chat and notifications');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.close();
    await app.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
