const { chromium } = require('playwright-core');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const fromBackend = require('node:module').createRequire(resolve('backend/package.json'));
const express = fromBackend('express');
process.env.NODE_ENV = 'test';
fromBackend('dotenv').config({ path: 'backend/.env.test', quiet: true });
assert.equal(new URL(process.env.DATABASE_URL).pathname, '/nethoc_test');
const { createApp } = require('../backend/dist/main');
const base = process.env.WEB_ORIGIN;
const evidence = process.env.NETHOC_SCREENSHOTS;
async function screenshot(page, name) {
  if (!evidence) return;
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.getByText(/^Chào mừng trở lại,|^Đã lưu ghi chú bài học/).first().waitFor({ state: 'hidden' });
  await page.evaluate(() => document.activeElement?.blur());
  await page.screenshot({ path: resolve(evidence, name + '.png'), animations: 'disabled' });
}
assert.equal(base, 'http://localhost:8081');
async function captureBaseline(browser, fixture) {
  if (!evidence || !process.env.NETHOC_BASELINE_DIST) return;
  const source = resolve(process.env.NETHOC_BASELINE_DIST);
  const baselinePort = 8087;
  const server = express()
    .use(express.static(source))
    .use((_, res) => res.sendFile(resolve(source, 'index.html')))
    .listen(baselinePort, '127.0.0.1');
  try {
    for (const lecturer of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        const local = 'http://127.0.0.1:' + baselinePort;
        await page.goto(local + '/login');
        await page.locator('input').first().fill(
          lecturer ? 'baotq@vku.udn.vn' : 'anhnm.23itb@vku.udn.vn',
        );
        await page.locator('input[type=password]').fill('password123');
        await page.getByText('Đăng nhập', { exact: true }).last().click();
        await page.getByText(lecturer ? 'Tài khoản' : 'Cá nhân', { exact: true }).first().waitFor();
        await page.getByText(/Xin chào,/).first().waitFor();
        await screenshot(page, (lecturer ? 'F051' : 'F013') + '-baseline');
        await page.getByRole('button', { name: 'Tin nhắn', exact: true }).click();
        await page.getByText('Giữ kết nối, cùng nhau tiến bộ.', { exact: true }).waitFor();
        await screenshot(page, (lecturer ? 'F087-lecturer' : 'F087-student') + '-baseline');
        if (lecturer) {
          await page.getByRole('button', { name: 'Chấm bài', exact: true }).click();
          await page.getByText(/^Chấm bài · /).waitFor();
          await screenshot(page, 'F077-baseline');
          await page.getByRole('button', { name: 'Lớp học', exact: true }).click();
          await page.getByText('Lớp đang dạy', { exact: true }).first().waitFor();
          await screenshot(page, 'F052-baseline');
          await page.goto(local + '/class/create');
          await page.getByPlaceholder('Ví dụ: Thiết kế Hệ thống Giao diện UX02').fill(fixture.title);
          await screenshot(page, 'F053-baseline');
          await page.getByText('UX/UI Design', { exact: true }).click();
          await page.getByText('Chọn học phần', { exact: true }).waitFor();
          await screenshot(page, 'F053-subject-baseline');
          await page.goto(local + '/class/create-success?' + new URLSearchParams({
            name: fixture.title, code: fixture.code,
          }));
          await page.getByText('Tạo lớp thành công', { exact: true }).waitFor();
          await screenshot(page, 'F054-baseline');
          await page.goto(local + '/lessons/manage');
          await page.getByText('Quản lý bài giảng học phần.', { exact: true }).waitFor();
          await screenshot(page, 'F063-baseline');
          await page.goto(local + '/reports/export/cls-ux01');
          await page.getByText('Chọn nội dung báo cáo', { exact: true }).waitFor();
          await screenshot(page, 'F086-baseline');
        } else {
          await page.getByRole('button', { name: 'Lớp học', exact: true }).click();
          await page.getByText('Lớp học của bạn', { exact: true }).waitFor();
          await screenshot(page, 'F014-baseline');
          await page.getByText('+ Tham gia lớp', { exact: true }).first().click();
          await page.getByText('Xem trước lớp học', { exact: true }).waitFor();
          await screenshot(page, 'F015-baseline');
          await page.getByText('WAIT01', { exact: true }).click();
          await page.getByText('Xác nhận tham gia', { exact: true }).click();
          await page.getByText('Chờ giảng viên duyệt', { exact: true }).waitFor();
          await screenshot(page, 'F015-pending-baseline');
          await page.goto(local + '/class/announcement/ann-1');
          await page.getByText('Chi tiết thông báo', { exact: true }).waitFor();
          await screenshot(page, 'F017-baseline');
          await page.goto(local + '/lessons/notes/les-2');
          await page.getByText('Ghi chú cá nhân', { exact: true }).waitFor();
          await screenshot(page, 'F028-baseline');
          await page.goto(local + '/lessons');
          await page.getByText('Bài học của lớp', { exact: true }).waitFor();
          await screenshot(page, 'F023-baseline');
          await page.goto(local + '/assignments');
          await page.getByText('Không bỏ lỡ một hạn nộp.', { exact: true }).waitFor();
          await screenshot(page, 'F031-baseline');
          await page.goto(local + '/assignments/essay/asg-1');
          await page.getByText('Chi tiết bài tập', { exact: true }).waitFor();
          await screenshot(page, 'F032-baseline');
          await page.goto(local + '/assignments/compose/asg-1');
          await page.getByText('Soạn bài làm', { exact: true }).first().waitFor();
          await page.getByPlaceholder('Nhập câu trả lời hoặc giải thích quyết định thiết kế của bạn...').fill('Student essay');
          await screenshot(page, 'F033-baseline');
          await page.getByText('Nộp bài làm', { exact: true }).click();
          await page.getByText('Xác nhận nộp bài?', { exact: true }).waitFor();
          await screenshot(page, 'F035-baseline');
          await page.goto(local + '/assignments/success');
          await page.getByText('Nộp bài thành công!', { exact: true }).waitFor();
          await screenshot(page, 'F036-baseline');
          await page.goto(local + '/notifications');
          await page.getByText('Đọc hết', { exact: true }).waitFor();
          await screenshot(page, 'F093-baseline');
          for (const [url, heading, frame] of [
            ['/grades', 'Bảng điểm tổng', 'F045'],
            ['/grades/cls-ux01', 'Chi tiết điểm lớp', 'F046'],
            ['/grades/progress', 'Tiến độ học tập', 'F047'],
            ['/grades/badges', 'Huy hiệu & thành tích', 'F050'],
          ]) {
            await page.goto(local + url);
            await page.getByText(heading, { exact: true }).first().waitFor();
            await screenshot(page, frame + '-baseline');
          }
          await page.setViewportSize({ width: 844, height: 390 });
          await page.goto(local + '/lessons/video-landscape/les-2');
          await page.getByText(/Thiết kế Component & Variants/).first().waitFor();
          await screenshot(page, 'F025-baseline');
          await page.setViewportSize({ width: 390, height: 844 });
          for (const [url, heading, frame] of [
            ['/role', 'Bạn đến với vai trò nào?', 'F005'],
            ['/school', 'Trường của bạn', 'F006'],
            ['/profile-setup', 'Hồ sơ sinh viên', 'F011'],
            ['/permissions', 'Nhắc bạn đúng lúc', 'F007'],
          ]) {
            await page.goto(local + url);
            await page.getByText(heading, { exact: true }).first().waitFor();
            await screenshot(page, frame + '-baseline');
          }
          await page.getByText('Để sau', { exact: true }).click();
          await page.getByText('Ảnh, QR & tệp', { exact: true }).waitFor();
          await screenshot(page, 'F008-baseline');
        }
      } finally {
        await page.context().close();
      }
    }
  } finally {
    server.close();
  }
}
async function main() {
  const packaged = process.env.NETHOC_LOCAL_CONTAINERS === '1';
  const app = packaged ? null : await createApp();
  await app?.listen(3049, '127.0.0.1');
  const server = packaged
    ? null
    : express()
        .use(express.static('dist'))
        .use((_, res) => res.sendFile(resolve('dist/index.html')))
        .listen(8081, '127.0.0.1');
  let browser;
  if (evidence) require('node:fs').mkdirSync(evidence, { recursive: true });
  const errors = [];
  try {
    browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true, args:['--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+resolve('test/essay-page.y4m')] });
    async function open(account) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(20000);
      page.on('pageerror', (e) => {
        errors.push(e.message);
        console.error(e.message.slice(0, 400));
      });
      page.on('response', (r) => {
        if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
      });
      if (evidence && account==='a') {
        await page.goto(base+'/splash');
        await page.getByText('Nét Học - Kết nối lớp học, nuôi dưỡng tương lai',{exact:true}).waitFor();
        await screenshot(page,'F001-current');
        await page.waitForURL(url=>url.pathname==='/intro');
        for(const [idx,heading] of ['Lớp học trong túi','Giao bài, nộp bài dễ dàng','Theo dõi điểm và tiến độ'].entries()){
          await page.getByText(heading,{exact:true}).waitFor();
          await screenshot(page,'F00'+(idx+2)+'-current');
          await page.getByRole('button',{name:idx===2?'Bắt đầu':'Tiếp',exact:true}).click();
        }
        await page.waitForURL((url)=>url.pathname==='/login');
        await page.goto(base+'/splash');
        await page.waitForURL((url)=>url.pathname==='/login');
        await page.getByLabel('Email',{exact:true}).fill('anhnm.23itb@vku.udn.vn');
        await page.locator('input[type=password]').fill('testonly');
        await screenshot(page,'FA01-current');
        await page.getByLabel('Email',{exact:true}).fill('absent@test.invalid');
        await page.locator('input[type=password]').fill('not-a-real-password');
        await page.getByText('Đăng nhập',{exact:true}).last().click();
        await page.getByText(/Email hoặc mật khẩu không chính xác/).waitFor();
        await screenshot(page,'FA01b-current');
      }
      await page.goto(base + '/login');
      await page
        .locator('input')
        .first()
        .fill(account + '@test.invalid');
      await page.locator('input[type=password]').fill(process.env.SEED_PASSWORD);
      await page.getByText('Đăng nhập', { exact: true }).last().click();
      await page
        .getByText('Cá nhân', { exact: true })
        .first()
        .waitFor();
      await page
        .getByText('Cá nhân', { exact: true })
        .first()
        .click();
      await page
        .getByText('Demo ' + account.toUpperCase(), { exact: true })
        .and(page.locator(':not([inert] *)'))
        .first()
        .waitFor();
      await page.waitForURL((url) => url.pathname === '/profile');
      await page.reload();
      await page.waitForURL((url) => url.pathname === '/profile');
      await page
        .getByText('Demo ' + account.toUpperCase(), { exact: true })
        .and(page.locator(':not([inert] *)'))
        .first()
        .waitFor();
      assert.equal(new URL(page.url()).pathname, '/profile');
      await screenshot(page, account === 'x' ? 'F101-current' : 'F094-current');
      console.log(account, 'profile restored');
      return page;
    }
    const x = await open('x'),
      a = await open('a');
    assert.notEqual(x.context(), a.context());
    const button = (p, name) => p.getByRole('button', { name, exact: true }).last().click();
    const click = (p, text) =>
      p.getByText(text, { exact: true }).and(p.locator(':not([inert] *)')).last().click();
    const fill = (p, field, value) => p.getByPlaceholder(field, { exact: true }).fill(value);
    if (evidence) {
      await a.goto(base + '/');
      await a.getByText('THỜI GIAN HỌC HÔM NAY', { exact: true }).waitFor();
      await screenshot(a, 'F013-current');
      await x.goto(base + '/');
      await x.getByText('TIẾT DẠY HÔM NAY', { exact: true }).waitFor();
      await screenshot(x, 'F051-current');
    }
    const title = 'Studio ' + Date.now();
    await click(x, 'Lớp học');
    await x.getByText('Lớp đang dạy', { exact: true }).first().waitFor();
    await screenshot(x, 'F052-current');
    await click(x, '+ Tạo lớp mới');
    await x.getByLabel('Tên lớp', { exact: true }).fill(title);
    await screenshot(x, 'F053-current');
    await click(x, 'Chọn học phần');
    await screenshot(x, 'F053-subject-current');
    await x.getByLabel('Nhập tên học phần', { exact: true }).fill('UX/UI Design');
    await button(x, 'Dùng học phần này');
    await click(x, 'Tạo lớp');
    await x.getByText('Tạo lớp thành công', { exact: true }).waitFor();
    const code = await x.getByLabel('Mã lớp', { exact: true }).innerText();
    assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
    await x.setViewportSize({ width: 390, height: 865 });
    await screenshot(x, 'F054-current');
    await x.setViewportSize({ width: 390, height: 844 });
    if (evidence) require('node:fs').writeFileSync(resolve(evidence, 'fixture.json'), JSON.stringify({ title, code }));
    await click(x, 'Vào lớp →');
    await click(a, 'Lớp học');
    await click(a, '+ Tham gia lớp');
    await a.getByLabel('Mã lớp', { exact: true }).fill(code);
    await a.getByText('Xem trước lớp học', { exact: true }).waitFor();
    await a.getByText(title, { exact: true }).waitFor();
    await screenshot(a, 'F015-current');
    await click(a, 'Xác nhận tham gia');
    await a.getByText('Đang chờ giảng viên duyệt', { exact: true }).waitFor();
    await a.getByText('Yêu cầu đã được gửi', { exact: true }).waitFor();
    await a.getByText('Vào lớp, bắt đầu học.', { exact: true }).scrollIntoViewIfNeeded();
    await a.getByLabel('Mã lớp', { exact: true }).press('Home');
    await screenshot(a, 'F015-pending-current');
    await button(x, 'Sinh viên');
    await click(x, 'Chờ duyệt (1)');
    await click(x, 'Duyệt');
    await x.getByText('Duyệt', { exact: true }).waitFor({ state: 'detached' });
    await a.goto(base + '/classes');
    await a.getByText(title, { exact: true }).and(a.locator(':not([inert] *)')).first().waitFor();
    await screenshot(a, 'F014-current');
    await click(a, title);
    await a.getByText('Thành viên', { exact: true }).waitFor();
    await a.reload();
    await a.getByText('Thành viên', { exact: true }).waitFor();
    console.log('G1 approved and reloaded');
    const cid = new URL(a.url()).pathname.split('/').pop();
    const space = base + '/class/' + cid;
    await a.getByText('Bảng tin đang chờ bạn', { exact: true }).waitFor();
    await screenshot(a, 'F016-empty-current');
    await click(a, 'Thành viên');
    await a.getByText('Bạn · Sinh viên', { exact: true }).waitFor();
    await screenshot(a, 'F018-current');
    await fill(a, 'Tìm tên thành viên', 'No such person');
    await a.getByText('Không tìm thấy sinh viên', { exact: true }).waitFor();
    await fill(a, 'Tìm tên thành viên', 'Demo A');
    await a.getByText('Bạn · Sinh viên', { exact: true }).waitFor();
    await a.goto(space);
    await a.getByRole('button', { name: 'Tùy chọn lớp học' }).click();
    await a.getByText('Rời lớp học này?', { exact: true }).waitFor();
    await screenshot(a, 'F022-current');
    await click(a, 'Hủy');
    await click(a, 'Tài liệu lớp →');
    await a.getByText('Chưa có tài liệu chia sẻ', { exact: true }).waitFor();
    await screenshot(a, 'F021-empty-current');
    await click(a, 'Về bảng tin lớp');
    await a.getByText('Bảng tin lớp', { exact: true }).waitFor();
    await x.goto(space);
    await click(x, 'Đăng bài');
    await button(x, 'Tùy chọn thông báo');
    await fill(x, 'Tiêu đề', 'Welcome');
    await x.getByLabel('Nội dung', { exact: true }).fill('Hello class');
    await click(x, 'Đăng');
    await x.getByText('Welcome', { exact: true }).waitFor();
    await a.goto(space);
    await a.getByText('Welcome', { exact: true }).waitFor();
    await screenshot(a, 'F016-current');
    await click(a, 'Welcome');
    await a.getByText('Chi tiết thông báo', { exact: true }).waitFor();
    await fill(a, 'Viết bình luận cho lớp...', 'Thanks for the announcement');
    await a.getByRole('button', { name: 'Gửi bình luận' }).click();
    await a.getByText('Thanks for the announcement', { exact: true }).waitFor();
    await a.reload();
    await a.getByText('Thanks for the announcement', { exact: true }).waitFor();
    await screenshot(a, 'F017-current');
    await button(x, 'Bài giảng');
    await x.getByText('Quản lý bài giảng học phần.', { exact: true }).waitFor();
    await click(x, '+ Tạo bài giảng');
    await x.getByLabel('Chương',{exact:true}).fill('First');
    await x.getByLabel('Tiêu đề bài giảng',{exact:true}).fill('Intro');
    await button(x, 'Bài đọc');
    await x.getByLabel('Mô tả bài giảng',{exact:true}).fill('A real lesson');
    await button(x, 'Tiếp tục đăng');
    await button(x, 'Đăng cho 1 nhóm');
    await button(x, 'Về quản lý bài giảng');
    await x.getByText('01. Intro', { exact: true }).waitFor();
    await screenshot(x, 'F063-current');
    await click(x, '01. Intro');
    await button(x, 'Tài liệu bài giảng');
    const pick = x.waitForEvent('filechooser');
    await click(x, 'Đính kèm tệp');
    await (await pick).setFiles('assets/images/favicon.png');
    await x.getByText(/^image\/png · /).waitFor();
    const PDFDocument = fromBackend('pdfkit');
    const pdf = new PDFDocument();
    const chunks = [];
    pdf.on('data', (data) => chunks.push(data));
    const complete = new Promise((resolve) => pdf.on('end', resolve));
    pdf.text('Private lesson').end();
    await complete;
    for (const [file, pattern] of [
      ['test/lesson.mp4', /^video\/mp4 · /],
      [
        { name: 'lesson.pdf', mimeType: 'application/pdf', buffer: Buffer.concat(chunks) },
        /^application\/pdf · /,
      ],
    ]) {
      const chooser = x.waitForEvent('filechooser');
      await click(x, 'Đính kèm tệp');
      await (await chooser).setFiles(file);
      await x.getByText(pattern).waitFor();
    }
    await a.goto(space);
    await a.getByText('Welcome', { exact: true }).waitFor();
    await a.getByText('1 bình luận · Xem thông báo →', { exact: true }).waitFor();
    await click(a, 'Tài liệu lớp →');
    await a.getByText('Intro.pdf', { exact: true }).waitFor();
    await screenshot(a, 'F021-current');
    await a.getByRole('tab', { name: 'PDF', exact: true }).click();
    assert.equal(await a.getByText('Intro.png', { exact: true }).count(), 0);
    const materialDownload = a.waitForEvent('download');
    await a.getByRole('button', { name: 'Tải Intro.pdf' }).click();
    assert.equal((await materialDownload).suggestedFilename(), 'Intro.pdf');
    await a.goto(space);
    await click(a, 'Bài học');
    await a.getByText('Bài học của lớp', { exact: true }).waitFor();
    await a.getByText('Intro', { exact: true }).waitFor();
    await screenshot(a, 'F023-current');
    await click(a, 'Intro');
    await a.getByRole('button', { name: 'Đánh dấu đã học', exact: true }).waitFor();
    await screenshot(a, 'F026-current');
    await button(a, 'Tăng cỡ chữ');
    await a.getByText('18', { exact: true }).waitFor();
    await button(a, 'Giảm cỡ chữ');
    const imageRequest = a.waitForResponse((r) => r.url().includes('/raw?ticket='));
    await a.getByText(/^image\/png · /).click();
    assert.equal((await imageRequest).status(), 200);
    await a.waitForFunction(() =>
      Array.from(document.images).some((img) => img.src.startsWith('blob:') && img.naturalWidth > 0),
    );
    await a.getByText(/^application\/pdf · /).click();
    const frame = a.locator('iframe[title="PDF"]');
    await frame.waitFor();
    assert.equal(
      await frame.evaluate(async (el) => (await (await fetch(el.src)).text()).slice(0, 5)),
      '%PDF-',
    );
    await a.getByText(/^video\/mp4 · /).click();
    const video = a.locator('video').last();
    await video.waitFor();
    await video.evaluate(async (v) => {
      v.muted = true;
      await v.play();
    });
    await a.waitForFunction(() =>
      Array.from(document.querySelectorAll('video')).some((v) => v.currentTime > 0.15),
    );
    await video.evaluate((v) => {
      v.pause();
      v.currentTime = 1;
    });
    assert.equal(await video.evaluate((v) => v.paused && v.duration === 2), true);
    console.log('Video playback and PDF frame verified');
    const finish = a.getByRole('button', { name: 'Đánh dấu đã học', exact: true });
    await finish.scrollIntoViewIfNeeded();
    const [completed] = await Promise.all([
      a.waitForResponse(
        (r) => new URL(r.url()).pathname.endsWith('/progress') && r.request().method() === 'POST',
      ),
      finish.click(),
    ]);
    assert.equal(completed.status(), 201);
    await a.getByText('Bạn đã hoàn thành bài học!', { exact: true }).waitFor();
    await screenshot(a, 'F030-current');
    await click(a, 'Ở lại bài học');
    await a.reload();
    await a.getByRole('button', { name: 'Đã học', exact: true }).waitFor();
    await screenshot(a, 'F026-done-current');
    console.log('content published and completed');
    await click(a, 'Ghi chú cá nhân');
    await a.getByText('Bạn chưa có ghi chú', { exact: true }).waitFor();
    await screenshot(a, 'F028-empty-current');
    await click(a, 'Tạo ghi chú đầu tiên');
    await fill(a, 'Ghi lại ý chính hoặc câu hỏi cần xem lại...', 'Review note');
    await click(a, 'Lưu ghi chú');
    await a.getByText('Review note', { exact: true }).waitFor();
    await a.reload();
    await a.getByText('Review note', { exact: true }).waitFor();
    await a.getByRole('button', { name: 'Sửa ghi chú' }).click();
    await a.getByText('Sửa ghi chú', {exact:true}).waitFor();
    await screenshot(a,'F028-edit-current');
    await fill(a, 'Ghi lại ý chính hoặc câu hỏi cần xem lại...', 'Edited review note');
    await click(a, 'Lưu thay đổi');
    await a.getByText('Edited review note', { exact: true }).waitFor();
    await screenshot(a, 'F028-current');
    await a.getByRole('button', { name: 'Xóa ghi chú' }).click();
    await a.getByText('Bạn chưa có ghi chú', { exact: true }).waitFor();
    console.log('private notes saved, reloaded, edited and deleted');
    if (evidence) {
      const lessonId = new URL(a.url()).pathname.split('/').pop();
      await a.setViewportSize({ width: 844, height: 390 });
      await a.goto(base + '/lessons/video-landscape/' + lessonId);
      await a.getByRole('button', { name: 'Phát video' }).waitFor();
      await screenshot(a, 'F025-current');
      await a.getByRole('button', { name: 'Khóa màn hình' }).click();
      assert.equal(await a.getByRole('button', { name: 'Phát video' }).count(), 0);
      await a.getByRole('button', { name: 'Mở khóa' }).click();
      await a.getByRole('button', { name: 'Tốc độ 1×' }).click();
      await a.getByRole('button', { name: 'Tốc độ 1.25×' }).waitFor();
      await a.mouse.click(100, 130);
      await a.getByRole('button', { name: 'Thu nhỏ' }).waitFor({ state: 'hidden' });
      await screenshot(a, 'F025-hidden-current');
      await a.mouse.click(100, 130);
      const play = a.getByRole('button', { name: 'Phát video' });
      await play.waitFor();
      const video = a.locator('video');
      const bounds = await video.boundingBox();
      assert.ok(bounds && bounds.width >= 840 && bounds.height >= 385);
      await play.click();
      await a.waitForFunction(() => [...document.querySelectorAll('video')].some((video) => video.currentTime > 0.2));
      await a.waitForFunction(() => document.querySelector('video')?.ended);
      await play.click();
      await a.waitForFunction(() => {
        const v = document.querySelector('video');
        return v && !v.paused && v.currentTime < v.duration;
      });
      await a.setViewportSize({ width: 390, height: 844 });
    }
    await x.goto(space);
    await button(x, 'Bài tập');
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
    await a.getByText('Không bỏ lỡ một hạn nộp.', { exact: true }).waitFor();
    await a.getByText(title + ' essay', { exact: true }).waitFor();
    await screenshot(a, 'F031-current');
    await click(a, title + ' essay');
    await a.getByText('Chi tiết bài tập', { exact: true }).waitFor();
    await screenshot(a, 'F032-current');
    await click(a, 'Soạn bài làm');
    await a.getByLabel('Nội dung bài làm').fill('Student essay');
    await screenshot(a, 'F033-current');
    await click(a,'Lưu bản nháp');
    await a.getByText('Đã lưu bản nháp',{exact:true}).waitFor();
    await a.reload();
    await a.getByText('Bản nháp',{exact:true}).waitFor();
    assert.equal(await a.getByLabel('Nội dung bài làm').inputValue(),'Student essay');
    await screenshot(a,'F033-draft-current');
    const essayFile = a.waitForEvent('filechooser');
    await click(a, 'Thêm tệp bài làm');
    await (await essayFile).setFiles({ name: 'essay.pdf', mimeType: 'application/pdf', buffer: Buffer.concat(chunks) });
    await a.getByText('essay.pdf', { exact: true }).waitFor();
    await a.reload();
    await a.getByText('essay.pdf', { exact: true }).waitFor();
    await a.context().grantPermissions(['camera'],{origin:base});
    await click(a,'Chụp ảnh bài làm');
    const allowCamera = a.getByRole('button',{name:'Cho phép máy ảnh',exact:true});
    await allowCamera.or(a.getByRole('button',{name:'Chụp trang',exact:true})).first().waitFor();
    if(await allowCamera.isVisible())await allowCamera.click();
    await a.bringToFront();
    await a.waitForFunction(()=>{
      const video=document.querySelector('video[srcobject]') || [...document.querySelectorAll('video')].find(v=>v.srcObject);
      if(!video || video.videoWidth<320 || video.videoHeight<200 || video.currentTime<0.3)return false;
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(video,0,0,32,32);
      return ctx.getImageData(0,0,32,32).data.some((v,i)=>i%4!==3&&v>50);
    });
    for(let i=1;i<=3;i++){
      await button(a,'Chụp trang');
      await a.getByText('Xem '+i+' trang đã chụp →',{exact:true}).waitFor();
    }
    await screenshot(a,'F034-current');
    await button(a,'Xem 3 trang đã chụp →');
    await button(a,'Xóa trang 3');
    await a.getByRole('button',{name:'Xoay 90°'}).first().click();
    await a.getByRole('button',{name:'Cắt lề 5%'}).first().click();
    await a.waitForFunction(()=>{
      const photos=[...document.images];
      return photos.some(i=>i.src.startsWith('blob:')&&i.naturalWidth===576&&i.naturalHeight===432) &&
        photos.some(i=>i.src.startsWith('data:image/jpeg')&&i.naturalWidth===480&&i.naturalHeight===640);
    });
    await screenshot(a,'F034-preview-current');
    await button(a,'Dùng 2 trang đã chụp');
    await a.getByText('Trang_2.jpg',{exact:true}).waitFor();
    await a.reload();
    await a.getByText('Trang_1.jpg',{exact:true}).waitFor();
    await a.context().clearPermissions();
    await click(a, 'Kiểm tra trước khi nộp');
    await a.getByText('Xác nhận nộp bài?', { exact: true }).waitFor();
    await screenshot(a, 'F035-current');
    await click(a, 'Nộp bài ngay');
    await a.getByText('Bài làm đã được gửi!', { exact: true }).waitFor();
    await screenshot(a, 'F036-current');
    await a.getByRole('button',{name:'Hủy nộp bài',exact:true}).waitFor();
    await click(a, 'Về danh sách bài tập');
    await click(a, 'Đã nộp');
    await click(a, title + ' essay');
    await a.getByText('Student essay', { exact: true }).and(a.locator(':not([inert] *)')).first().waitFor();
    await screenshot(a, 'F032-sent-current');
    const attachment = a.getByRole('button', { name: /^application\/pdf · / });
    await attachment.waitFor();
    const submittedBytes = a.waitForResponse((r) => r.url().includes('/raw?ticket='));
    await attachment.click();
    const submittedPdf = await submittedBytes;
    assert.equal(submittedPdf.status(), 200);
    assert.equal((await submittedPdf.body()).subarray(0, 5).toString(), '%PDF-');
    await x.goto(base + '/grading');
    await click(x, 'Tất cả lớp');
    await x.getByText('Lọc theo lớp', { exact: true }).waitFor();
    await click(x, title);
    const pending = x.getByText(title + ' essay', { exact: true });
    await pending.waitFor();
    await screenshot(x, 'F077-current');
    await pending.locator('../..').getByRole('button', { name: /Demo A/ }).click();
    const pagePhoto=x.getByRole('button',{name:/^image\/jpeg · /});
    await pagePhoto.first().waitFor();
    assert.equal(await pagePhoto.count(),2);
    const photoBytes=x.waitForResponse(r=>r.url().includes('/raw?ticket='));
    await pagePhoto.first().click();
    assert.equal((await (await photoBytes).body()).subarray(0,3).toString('hex'),'ffd8ff');
    console.log('private draft, multipage camera, image edits and lecturer download verified');
    await fill(x, 'Điểm', '8');
    await fill(x, 'Nhận xét', 'Feedback');
    await click(x, 'Lưu điểm');
    await click(x, 'Công bố điểm');
    await x.getByText('Điểm · 8/10', { exact: true }).waitFor();
    await a.reload();
    await a.getByText(/Nhận xét GV: Feedback/).waitFor();
    console.log('essay submitted graded and published');
    const stamp = (hours) => new Date(Date.now() + hours * 3600000).toISOString().slice(0, 16);

    await x.goto(space);
    await button(x, 'Bài tập');
    await click(x, 'Tạo bài kiểm tra');
    await fill(x, 'Tên bài', title + ' quiz');
    await fill(x, 'Yêu cầu', 'Select one');
    await x.getByPlaceholder('YYYY-MM-DDTHH:mm').last().fill(stamp(24));
    await fill(x, 'Câu hỏi', 'Pick a letter');
    await fill(x, 'Lựa chọn', 'A|B');
    await fill(x, 'Đáp án', 'A');
    await button(x, 'Lưu và thêm câu');
    await x.getByText(/Xóa câu 1/).waitFor();
    await button(x, 'Nhiều đáp án');
    await fill(x, 'Câu hỏi', 'Những cách nào giúp bạn thấu hiểu người dùng?');
    await fill(x, 'Lựa chọn', 'Phỏng vấn người dùng|Chỉ dựa vào suy đoán cá nhân|Quan sát hành vi thực tế|Bỏ qua phản hồi');
    await fill(x, 'Đáp án', 'Phỏng vấn người dùng|Quan sát hành vi thực tế');
    await button(x, 'Lưu và thêm câu');
    await x.getByText(/Xóa câu 2/).waitFor();
    await button(x, 'Trả lời ngắn');
    await fill(x, 'Câu hỏi', 'Hoàn thành khái niệm sau.');
    await fill(x, 'Đáp án', 'Thấu cảm');
    await button(x, 'Lưu và thêm câu');
    await x.getByText(/Xóa câu 3/).waitFor();
    await x.getByLabel('Mở đáp án khi hết lượt').click();
    await button(x, 'Giao bài');
    await x.getByText('Công bố kết quả', { exact: true }).waitFor();
    await a.goto(base + '/assignments');
    await click(a, title + ' quiz');
    await a.getByText('Bắt đầu làm bài', { exact: true }).waitFor();
    await screenshot(a, 'F037-current');
    await button(a, 'Bắt đầu làm bài');
    await a.getByText('Pick a letter', { exact: true }).waitFor();
    await screenshot(a, 'F038-current');
    await button(a, 'A');
    await button(a, 'Câu tiếp theo →');
    await a.getByText('Chọn nhiều đáp án', { exact: true }).waitFor();
    await screenshot(a, 'F039-current');
    await button(a, 'Phỏng vấn người dùng');
    await button(a, 'Quan sát hành vi thực tế');
    await button(a, 'Câu tiếp theo →');
    await a.getByLabel('Câu trả lời của bạn').fill('Thấu cảm');
    await a.getByText(/8 .*Đã lưu tự động/).waitFor();
    await screenshot(a, 'F040-current');
    await a.reload();
    await a.getByText('Pick a letter', { exact: true }).waitFor();
    await button(a, 'Đánh dấu xem lại');
    await button(a, 'Danh sách câu hỏi');
    await a.getByText('3 / 3 câu', { exact: true }).waitFor();
    await a.getByText('⚑ Xem lại', { exact: true }).waitFor();
    await a.getByText('Đã đánh dấu xem lại câu này', { exact: true }).waitFor({ state: 'hidden' });
    await screenshot(a, 'F041-current');
    await button(a, 'Câu 3');
    assert.equal(await a.getByLabel('Câu trả lời của bạn').inputValue(), 'Thấu cảm');
    await button(a, 'Nộp bài kiểm tra');
    await a.getByText('Nộp bài kiểm tra?', { exact: true }).waitFor();
    await screenshot(a, 'F042-current');
    await button(a, 'Tiếp tục làm bài');
    await button(a, 'Nộp bài kiểm tra');
    await button(a, 'Xác nhận nộp bài');
    await a.getByText('Chờ GV công bố điểm', { exact: true }).waitFor();
    assert.equal(await a.getByText('10/10', { exact: true }).count(), 0);
    assert.equal(await a.getByText('Xem lại bài & nhận xét', { exact: true }).count(), 0);
    await screenshot(a, 'F043-current');
    await button(x, 'Công bố kết quả');
    await x.getByText('Công bố kết quả', { exact: true }).waitFor({ state: 'detached' });
    await a.reload();
    await a.getByText('10/10', { exact: true }).waitFor();
    await screenshot(a, 'F043-released-current');
    await button(a, 'Xem lại bài & nhận xét');
    await a.getByText('Đáp án gợi ý: Thấu cảm', { exact: true }).waitFor();
    await screenshot(a, 'F044-current');
    await button(a, 'Về kết quả');
    await a.getByText('10/10', { exact: true }).waitFor();
    console.log('quiz graded and released');
    await x.goto(space);
    await button(x, 'Điểm danh');
    await fill(x, 'Tên buổi học', 'Session');
    await x.getByPlaceholder('YYYY-MM-DDTHH:mm').first().fill(stamp(8));
    await x.getByPlaceholder('YYYY-MM-DDTHH:mm').last().fill(stamp(9));
    await button(x, 'Tạo buổi học');
    await button(x, 'Demo A · Có mặt');
    await button(x, 'Demo A · Trễ');
    await button(x, 'Demo A · Vắng');
    await button(x, 'Lưu điểm danh →');
    await x.getByText('Đã lưu điểm danh', { exact: true }).waitFor();
    await a.goto(space);
    await button(a, 'Điểm danh');
    await a.getByText('Điểm danh của tôi', { exact: true }).waitFor();
    await screenshot(a,'F048-current');
    await button(a, '+ Gửi đơn xin nghỉ');
    await a.getByLabel('Lý do xin nghỉ',{exact:true}).fill('Medical');
    await button(a, 'Gửi đơn xin nghỉ');
    const leaveCard = a.getByText('Đơn xin nghỉ của bạn', { exact: true }).locator('..');
    await leaveCard.getByText('Medical', { exact: true }).waitFor();
    await leaveCard.getByText('Chờ duyệt', { exact: true }).waitFor();
    await x.reload();
    await button(x, 'Tùy chọn điểm danh');
    await button(x, 'Duyệt đơn xin nghỉ');
    await x.getByText('Medical', { exact: true }).waitFor();
    await button(x, 'Duyệt');
    await x.getByText('Đã duyệt · Nghỉ có phép', { exact: true }).waitFor();
    await x.getByText('Lý do: Medical', { exact: true }).waitFor();
    await a.reload();
    await leaveCard.getByText('Đã duyệt', { exact: true }).waitFor();
    await screenshot(a,'F049-approved-current');
    await button(a,'Về điểm danh của tôi');
    await a.getByText('Có phép', { exact: true }).waitFor();
    await a.getByText('1 có phép', { exact:true }).waitFor();
    await x.goto(space);
    await button(x, 'Báo cáo');
    await x.getByText(/Trung bình · 9.00/).waitFor();
    await screenshot(x, 'F083-current');
    await a.goto(base + '/grades/' + cid);
    await a.getByText('Chi tiết điểm lớp', { exact: true }).waitFor();
    await a.getByText('9,0', { exact: true }).waitFor();
    await screenshot(a, 'F046-current');
    await a.goto(base + '/grades');
    await a.getByText('Điểm trung bình theo lớp', { exact: true }).waitFor();
    await screenshot(a, 'F045-current');
    await a.goto(base + '/grades/progress');
    await a.getByText('Bài tập đã nộp', { exact: true }).first().waitFor();
    await screenshot(a, 'F047-current');
    await a.goto(base + '/grades/badges');
    await a.getByText('Khởi đầu', { exact: true }).waitFor();
    await screenshot(a, 'F050-current');
    await x.getByText('Đã nộp 2/2 (100%)').waitFor();
    await click(x, 'Xuất báo cáo →');
    await x.getByText('Chọn nội dung báo cáo', { exact: true }).waitFor();
    await screenshot(x, 'F086-current');
    await click(x, 'Điểm');
    await click(x, 'Excel');
    await click(x, 'Xuất báo cáo');
    await x.getByText('Xuất báo cáo thành công', { exact: true }).waitFor();
    await screenshot(x, 'F086-done-current');
    const download = x.waitForEvent('download');
    await click(x, 'Mở file');
    assert.equal((await download).suggestedFilename(), 'nethoc-report.xlsx');
    console.log('attendance leave and report verified');
    for (const p of [a, x]) {
      await p.goto(space);
      await button(p, p === x ? 'Bài giảng' : 'Bài học');
      await click(p, p === x ? '01. Intro' : 'Intro');
      if (p === x) await button(p, 'Tài liệu bài giảng');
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
    const createdEvent = a.waitForResponse(r => r.url().endsWith('/v1/events') && r.request().method() === 'POST');
    await button(a, 'Lưu sự kiện');
    assert.equal((await createdEvent).status(), 201);
    await a.reload();
    const event = a.getByText(title, { exact: true }).and(a.locator(':not([inert] *)')).first();
    const nextEvents = a.getByRole('button', { name: 'Sự kiện tiếp theo', exact: true });
    for (let skip = 0; ; skip += 50) {
      await event.or(nextEvents).first().waitFor();
      if (await event.isVisible()) break;
      assert.ok(skip < 5000, 'calendar pagination did not reach the new event');
      const result = a.waitForResponse(r => r.url().includes('/v1/events?') &&
        new URL(r.url()).searchParams.get('skip') === String(skip + 50));
      await nextEvents.click();
      assert.equal((await result).status(), 200);
    }
    await event.waitFor();
    for (const p of [a, x]) {
      await p.goto(base + '/messages');
      await p.getByText('Giữ kết nối, cùng nhau tiến bộ.', { exact: true }).waitFor();
      await screenshot(p, (p === x ? 'F087-lecturer' : 'F087-student') + '-current');
      await button(p, 'Trò chuyện theo lớp');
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
    await screenshot(x, 'F093-current');
    await x.getByText(/^Chưa đọc \(\d+\)$/).click();
    await click(x, 'Đọc hết');
    await x.getByText('Chưa đọc (0)', { exact: true }).waitFor();
    await x.getByText('Không có thông báo mới', { exact: true }).waitFor();
    console.log('G2 Q&A calendar chat and notifications');
    await a.setViewportSize({ width: 1280, height: 800 });
    await a.goto(base + '/class/create');
    await a.waitForURL((url) => url.pathname !== '/class/create');
    await a.goto(base + '/profile');
    await a.getByText('Demo A', { exact: true }).first().waitFor();
    assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await a.getByText('Demo A', { exact: true }).first().isVisible());
    console.log('Wide viewport and wrong-role navigation checked');
    await a.setViewportSize({ width: 390, height: 844 });
    if (!packaged) {
      const { readFileSync } = require('node:fs');
      const { randomUUID, createHash } = require('node:crypto');
      const email = randomUUID() + '@test.invalid';
      const password = randomUUID();
      const mail = () =>
        JSON.parse(
          readFileSync(
            'backend/.local/mail/' + createHash('sha256').update(email).digest('hex') + '.json',
          ),
        ).text;
      const signIn = async (pass) => {
        await a.locator('input').first().fill(email);
        await a.locator('input[type=password]').first().fill(pass);
        await click(a, 'Đăng nhập');
      };
      const logout = async () => {
        await a.goto(base + '/profile');
        await click(a, 'Đăng xuất');
        await a.getByText('Đăng xuất khỏi Nét Học?', { exact: true }).waitFor();
        await a.getByRole('button', { name: 'Đăng xuất', exact: true }).last().click();
        await a.waitForURL((url) => url.pathname === '/login');
      };
      await logout();
      await a.goto(base + '/register');
      await a.getByLabel('Họ và tên', {exact:true}).waitFor();
      await screenshot(a,'FA02-current');
      if(evidence){
        await click(a,'Tạo tài khoản');
        await a.getByText('Vui lòng nhập họ và tên.',{exact:true}).waitFor();
        await screenshot(a,'FA02c-current');
      }
      await a.getByLabel('Họ và tên', { exact: true }).fill('QA New Student');
      await a.getByLabel('Email', { exact: true }).fill(email);
      await a.getByLabel('Mật khẩu', { exact: true }).fill(password);
      await screenshot(a,'FA02d-current');
      await click(a, 'Tạo tài khoản');
      await a.getByText('Kiểm tra hộp thư của bạn', { exact: true }).waitFor();
      await screenshot(a,'FA02b-current');
      await button(a,'Gửi lại email');
      await a.getByText('Đã tiếp nhận yêu cầu',{exact:true}).waitFor();
      await a.goto(mail());
      await click(a, 'Xác nhận');
      await a.waitForURL((url) => url.pathname === '/login');
      await signIn(password);
      await a.getByText('Bạn đến với vai trò nào?', { exact: true }).waitFor();
      await screenshot(a, 'F005-default-current');
      await click(a, 'Tôi là Sinh viên');
      await screenshot(a, 'F005-current');
      await click(a, 'Tiếp tục');
      await a.getByText('Trường của bạn', { exact: true }).waitFor();
      await a.getByText('Nhập tên trường để tìm kiếm',{exact:true}).waitFor();
      await screenshot(a,'F006-empty-current');
      const searchSchool = a.getByLabel('Tìm trường',{exact:true});
      if(evidence){
        // Hold the actual request long enough to inspect its pending state.
        let resume;
        const blocked = new Promise((done) => { resume = done; });
        const searchPattern = '**/v1/schools?*';
        await a.route(searchPattern, async (route) => {
          await blocked;
          await route.continue();
        }, {times: 1});
        try {
          await searchSchool.fill('Đại học Việt');
          await a.getByText('Đang tìm trường...', {exact:true}).waitFor();
          await screenshot(a,'F006-loading-current');
        } finally {
          resume();
        }
        await a.getByText('Đang tìm trường...', {exact:true}).waitFor({state:'hidden'});
        await searchSchool.fill('Truong khong ton tai');
        await a.getByText('Không tìm thấy kết quả phù hợp.',{exact:true}).waitFor();
        await screenshot(a,'F006-error-current');
        await click(a,'Nhập trường thủ công');
        await a.getByLabel('Tên trường',{exact:true}).fill('Đại học Mở Hà Nội');
        await a.getByLabel('Tỉnh / Thành phố',{exact:true}).fill('Hà Nội');
        await a.getByLabel('Bậc đào tạo',{exact:true}).fill('Đại học');
        await screenshot(a,'F006-manual-current');
        await button(a,'Xác nhận');
        await a.getByText('Đã lưu trường thủ công',{exact:true}).waitFor();
        await screenshot(a,'F006-confirm-current');
        await a.getByLabel('Quay lại',{exact:true}).last().click();
      }
      await searchSchool.fill('Demo');
      await click(a, 'Demo School');
      await screenshot(a, 'F006-current');
      await click(a, 'Tiếp tục');
      await a.getByLabel('Ngày sinh').fill('31 / 02 / 2005');
      await button(a,'Lưu');
      await a.getByText(/Nhập ngày sinh hợp lệ/).waitFor();
      await screenshot(a,'F011-error-current');
      await a.getByLabel('Ngày sinh').fill('15 / 08 / 2005');
      for(let year=1;year<=4;year++) await button(a,'Năm học');
      await a.getByLabel('Lớp',{exact:true}).fill('UX/UI · 23ITB');
      await a.getByLabel('Mã lớp (không bắt buộc)').fill(code);
      await screenshot(a, 'F011-current');
      await click(a,'Đổi ảnh');
      await a.getByText('Thêm ảnh đại diện',{exact:true}).waitFor();
      await screenshot(a,'F011-avatar-current');
      const chooser=a.waitForEvent('filechooser');
      await button(a,'Chọn từ thư viện');
      const uploaded=a.waitForResponse(r=>r.url().endsWith('/bytes')&&r.request().method()==='POST');
      await (await chooser).setFiles(resolve('assets/images/favicon.png'));
      assert.equal((await uploaded).status(),201);
      await a.getByText('Đổi ảnh',{exact:true}).waitFor();
      await click(a, 'Lưu');
      await a.getByText('Nhắc bạn đúng lúc', { exact: true }).waitFor();
      await screenshot(a, 'F007-current');
      await button(a,'Cho phép');
      await a.getByText(/muốn gửi thông báo/).waitFor();
      await screenshot(a,'F007-prompt-current');
      await button(a,'Không cho phép');
      await a.getByText('Ảnh, QR & tệp', { exact: true }).waitFor();
      await screenshot(a, 'F008-current');
      await button(a,'Cho phép');
      await a.getByText(/muốn truy cập Máy ảnh/).waitFor();
      await screenshot(a,'F008-camera-current');
      await button(a,'Không cho phép');
      await a.getByText(/muốn truy cập Thư viện ảnh/).waitFor();
      await screenshot(a,'F008-library-current');
      await button(a,'Không cho phép');
      for (const [idx,heading] of ['Lớp học của bạn ở đây','Nộp bài dễ dàng','Theo dõi tiến độ học tập'].entries()){
        await a.getByText(heading,{exact:true}).waitFor();
        await screenshot(a,'F009-'+(idx+1)+'-current');
        if(idx<2)await button(a,'Tiếp');
      }
      await click(a, 'Bỏ qua');
      await a.waitForURL((url) => url.pathname === '/');
      await a.getByText('Cá nhân', { exact: true }).first().waitFor();
      await logout();
      await a.goto(base + '/forgot-password');
      await a.getByText('Khôi phục tài khoản',{exact:true}).waitFor();
      await screenshot(a,'FA03-current');
      await a.locator('input').first().fill(email);
      await a.getByRole('button').filter({ hasText: /Gửi/ }).click();
      await a.waitForURL((url) => url.pathname === '/login');
      await a.goto(mail());
      const changed = randomUUID();
      await a.locator('input[type=password]').fill(changed);
      await click(a, 'Xác nhận');
      await a.waitForURL((url) => url.pathname === '/login');
      await signIn(changed);
      await click(a, 'Cá nhân');
      await a.getByText('QA New Student', { exact: true }).and(a.locator(':not([inert] *)')).waitFor();
      assert.equal(await a.getByText('Demo A', { exact: true }).count(), 0);
      await a.getByText('Năm 4 · UX/UI · 23ITB',{exact:true}).waitFor();
      await a.locator('img[src^="data:image/png"]').first().waitFor({state:'attached'});
      await click(a,'Chỉnh sửa hồ sơ');
      await a.getByLabel('Mã sinh viên').fill('S01');
      await button(a,'Lưu thay đổi');
      await a.getByText('Năm 4 · UX/UI · 23ITB · S01',{exact:true}).waitFor();
      console.log('Sign-up, verification, school setup, account change, logout and reset verified');
    }
    await captureBaseline(browser, { title, code });
    assert.deepEqual(errors, []);
  } catch (e) {
    const page = browser?.contexts().at(-1)?.pages().at(-1);
    if (page) await page.screenshot({ path: 'backend/.local/smoke-failure.png' }).catch(() => {});
    throw e;
  } finally {
    await browser?.close();
    server?.close();
    await app?.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
