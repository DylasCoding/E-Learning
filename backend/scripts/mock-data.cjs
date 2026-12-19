// Fills the local nethoc_dev database with realistic Vietnamese mock data.
// Usage (from backend, after `npm run build` and `npm run seed`):
//   npm run mock            # add mock data (refuses if it already exists)
//   npm run mock -- --reset # delete previous mock data, then add it again
require('dotenv').config({ quiet: true });
const { PrismaClient } = require('@prisma/client');
const { hash } = require('../dist/core');

const url = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV === 'production' || url.pathname !== '/nethoc_dev' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  throw Error('mock-data only runs against a local nethoc_dev database');

const db = new PrismaClient();
const PASSWORD = 'SinhVien@2026';
// Join codes must be 6–12 letters/digits. Mock classes use "<course>NH", e.g. UX301NH.
const CODE_SUFFIX = 'NH';
const mockCodes = () => COURSES.map((c) => c.code + CODE_SUFFIX);
// Older runs used "MOCK-" prefixed codes; keep matching them so --reset cleans up.
const isMockClass = () => ({ OR: [{ code: { in: mockCodes() } }, { code: { startsWith: 'MOCK-' } }] });
const DAY = 86400000, HOUR = 3600000, MIN = 60000;
const now = Date.now();
const at = (days, hours = 0) => new Date(now + days * DAY + hours * HOUR);
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (xs) => xs[Math.floor(rand() * xs.length)];
const chance = (p) => rand() < p;
const sample = (xs, n) => [...xs].sort(() => rand() - 0.5).slice(0, n);

const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ'];
const middle = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Gia', 'Thanh', 'Hoài', 'Quốc', 'Khánh', 'Bảo'];
const first = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hiếu', 'Huy', 'Khoa', 'Linh', 'Long', 'Mai', 'Nam', 'Ngân', 'Phúc', 'Quân', 'Tâm', 'Thảo', 'Trang', 'Tú', 'Vy'];
const fullName = () => `${pick(lastNames)} ${pick(middle)} ${pick(first)}`;

const COURSES = [
  { code: 'UX301', lecturer: 'x', name: 'Thiết kế trải nghiệm người dùng', subject: 'Thiết kế UX/UI', room: 'A2-301', schedule: 'Thứ 2, 07:30–10:00',
    chapters: {
      'Nhập môn UX': ['UX là gì và vì sao quan trọng', 'Quy trình Design Thinking', 'Vai trò của nhà thiết kế UX'],
      'Nghiên cứu người dùng': ['Phỏng vấn người dùng', 'Xây dựng persona', 'User journey map'],
      'Wireframe và Prototype': ['Wireframe độ trung thực thấp', 'Prototype tương tác với Figma', 'Kiểm thử khả dụng'],
    } },
  { code: 'UI302', lecturer: 'x', name: 'Thiết kế giao diện di động', subject: 'Thiết kế UX/UI', room: 'A2-305', schedule: 'Thứ 4, 13:00–15:30',
    chapters: {
      'Nền tảng thị giác': ['Lưới và khoảng cách', 'Typography cho màn hình nhỏ', 'Màu sắc và độ tương phản'],
      'Hệ thống thiết kế': ['Design token', 'Thư viện component', 'Tài liệu hoá design system'],
      'Mẫu giao diện di động': ['Điều hướng trên di động', 'Form và nhập liệu', 'Trạng thái rỗng và lỗi'],
    } },
  { code: 'MOB303', lecturer: 'y', name: 'Lập trình ứng dụng di động', subject: 'Công nghệ phần mềm', room: 'B1-204', schedule: 'Thứ 3, 09:30–12:00',
    chapters: {
      'React Native cơ bản': ['Component và props', 'State và hooks', 'Style với Flexbox'],
      'Điều hướng và dữ liệu': ['Expo Router', 'Gọi API với fetch', 'Quản lý cache với React Query'],
      'Phát hành ứng dụng': ['Build với EAS', 'Thông báo đẩy', 'Tối ưu hiệu năng'],
    } },
  { code: 'HCI304', lecturer: 'gv1', name: 'Tương tác người – máy', subject: 'Khoa học máy tính', room: 'C3-102', schedule: 'Thứ 6, 07:30–10:00',
    chapters: {
      'Nguyên lý HCI': ['Mô hình tư duy', 'Định luật Fitts và Hick', '10 nguyên tắc của Nielsen'],
      'Khả năng tiếp cận': ['Chuẩn WCAG', 'Trình đọc màn hình', 'Thiết kế bao trùm'],
      'Đánh giá giao diện': ['Heuristic evaluation', 'A/B testing', 'Đo lường trải nghiệm'],
    } },
];

const QUIZ = [
  { prompt: 'Bước đầu tiên của Design Thinking là gì?', type: 'single', options: ['Thấu cảm', 'Định nghĩa', 'Ý tưởng', 'Thử nghiệm'], key: ['Thấu cảm'], explanation: 'Design Thinking bắt đầu bằng việc thấu hiểu người dùng.' },
  { prompt: 'Những công cụ nào dùng để làm prototype?', type: 'multiple', options: ['Figma', 'Excel', 'ProtoPie', 'Notepad'], key: ['Figma', 'ProtoPie'], explanation: 'Figma và ProtoPie hỗ trợ prototype tương tác.' },
  { prompt: 'Tỉ lệ tương phản tối thiểu cho văn bản thường theo WCAG AA?', type: 'single', options: ['3:1', '4.5:1', '7:1', '2:1'], key: ['4.5:1'], explanation: 'WCAG AA yêu cầu 4.5:1 cho văn bản thường.' },
  { prompt: 'Viết tắt của "User Experience" là gì?', type: 'short', options: [], key: ['UX'], explanation: '' },
  { prompt: 'Kích thước vùng chạm tối thiểu khuyến nghị trên iOS?', type: 'single', options: ['24pt', '32pt', '44pt', '60pt'], key: ['44pt'], explanation: 'Apple khuyến nghị tối thiểu 44×44pt.' },
];

// Marks question-bank items created by this script so --reset can remove them.
const BANK_HINT = 'Câu hỏi mẫu';
const BANK = [
  ...QUIZ,
  { prompt: 'Định luật Fitts mô tả điều gì?', type: 'single', options: ['Thời gian trỏ tới mục tiêu', 'Số lựa chọn trong menu', 'Độ tương phản màu', 'Tốc độ tải trang'], key: ['Thời gian trỏ tới mục tiêu'], explanation: '' },
  { prompt: 'Những yếu tố nào thuộc heuristic của Nielsen?', type: 'multiple', options: ['Hiển thị trạng thái hệ thống', 'Ngăn ngừa lỗi', 'Dùng nhiều màu sắc', 'Nhất quán và tiêu chuẩn'], key: ['Hiển thị trạng thái hệ thống', 'Ngăn ngừa lỗi', 'Nhất quán và tiêu chuẩn'], explanation: '' },
  { prompt: 'Phương pháp so sánh hai phiên bản giao diện với người dùng thật gọi là gì?', type: 'short', options: [], key: ['A/B testing', 'AB testing'], explanation: '' },
].map((q) => ({ ...q, hint: BANK_HINT }));

const reading = (title, chapter, course) => `# ${title}

Bài học này thuộc chương "${chapter}" của học phần ${course}.

## Mục tiêu
- Hiểu khái niệm chính của "${title}".
- Áp dụng được vào bài tập nhóm và đồ án cuối kỳ.
- Biết cách tự đánh giá sản phẩm của mình.

## Nội dung chính
${title} là một phần quan trọng trong quá trình thiết kế sản phẩm số. Khi làm việc, hãy luôn bắt đầu từ nhu cầu thật của người dùng, ghi lại giả định và kiểm chứng chúng càng sớm càng tốt.

Ví dụ: với một ứng dụng học trực tuyến, sinh viên cần tìm bài học nhanh, theo dõi tiến độ và nhận thông báo hạn nộp bài đúng lúc.

## Ghi nhớ
> Thiết kế tốt là thiết kế giải quyết đúng vấn đề cho đúng người.

## Bài tập nhỏ
Chọn một ứng dụng bạn dùng hằng ngày và viết 3 nhận xét liên quan đến "${title}".`;

async function reset() {
  const classes = await db.class.findMany({ where: isMockClass(), select: { id: true } });
  const classIds = classes.map((c) => c.id);
  const mockUsers = await db.user.findMany({ where: { email: { startsWith: 'mock.' } }, select: { id: true } });
  const userIds = mockUsers.map((u) => u.id);
  const inClass = { classId: { in: classIds } };
  const assignments = { assignment: inClass };
  const lessons = { lesson: { chapter: inClass } };
  await db.$transaction([
    db.vote.deleteMany({ where: { answer: { question: lessons } } }),
    db.answer.deleteMany({ where: { question: lessons } }),
    db.question.deleteMany({ where: lessons }),
    db.note.deleteMany({ where: lessons }),
    db.progress.deleteMany({ where: lessons }),
    db.grade.deleteMany({ where: { submission: assignments } }),
    db.submission.deleteMany({ where: assignments }),
    db.attempt.deleteMany({ where: assignments }),
    db.essayDraft.deleteMany({ where: assignments }),
    db.target.deleteMany({ where: assignments }),
    db.lesson.deleteMany({ where: { chapter: inClass } }),
    db.chapter.deleteMany({ where: inClass }),
    db.assignment.deleteMany({ where: inClass }),
    db.comment.deleteMany({ where: { announcement: inClass } }),
    db.announcementRead.deleteMany({ where: { announcement: inClass } }),
    db.announcement.deleteMany({ where: inClass }),
    db.message.deleteMany({ where: { conversation: inClass } }),
    db.participant.deleteMany({ where: { conversation: inClass } }),
    db.conversation.deleteMany({ where: inClass }),
    db.attendance.deleteMany({ where: { meeting: inClass } }),
    db.leave.deleteMany({ where: { meeting: inClass } }),
    db.meeting.deleteMany({ where: inClass }),
    db.event.deleteMany({ where: { OR: [inClass, { title: { startsWith: '[Mock]' } }] } }),
    db.lecturerNote.deleteMany({ where: inClass }),
    db.enrollment.deleteMany({ where: inClass }),
    db.class.deleteMany({ where: { id: { in: classIds } } }),
    db.delivery.deleteMany({ where: { notification: { event: { startsWith: 'mock:' } } } }),
    db.notification.deleteMany({ where: { event: { startsWith: 'mock:' } } }),
    db.bankItem.deleteMany({ where: { data: { path: ['hint'], equals: BANK_HINT } } }),
    // Rows mock users created while the app was used (outside mock classes).
    db.delivery.deleteMany({ where: { notification: { userId: { in: userIds } } } }),
    db.notification.deleteMany({ where: { userId: { in: userIds } } }),
    db.device.deleteMany({ where: { userId: { in: userIds } } }),
    db.bankItem.deleteMany({ where: { ownerId: { in: userIds } } }),
    db.event.deleteMany({ where: { ownerId: { in: userIds } } }),
    db.attachment.deleteMany({ where: { ownerId: { in: userIds } } }),
    db.session.deleteMany({ where: { userId: { in: userIds } } }),
    db.challenge.deleteMany({ where: { userId: { in: userIds } } }),
    db.user.deleteMany({ where: { id: { in: userIds } } }),
  ]);
  console.log(`Removed ${classIds.length} mock classes and ${userIds.length} mock users`);
}

async function main() {
  if (process.argv.includes('--reset')) await reset();
  if (await db.class.count({ where: isMockClass() }))
    throw Error('Mock data already exists. Run `npm run mock -- --reset` to recreate it.');

  const passwordHash = await hash(PASSWORD);
  const schools = [];
  for (const [name, city, level] of [['Demo School', 'TP. Hồ Chí Minh', 'Đại học'], ['Đại học Bách khoa', 'TP. Hồ Chí Minh', 'Đại học'], ['Đại học Công nghệ', 'Hà Nội', 'Đại học'], ['Cao đẳng FPT', 'Đà Nẵng', 'Cao đẳng']])
    schools.push(await db.school.upsert({ where: { name }, create: { name, city, level }, update: { city, level } }));
  const school = schools[0];

  // Lecturers: existing x, y plus one mock lecturer.
  const lecturers = {
    x: await db.user.update({ where: { email: 'x@test.invalid' }, data: { fullName: 'TS. Trần Minh Khoa', department: 'Khoa Thiết kế', phone: '0901 234 567' } }),
    y: await db.user.update({ where: { email: 'y@test.invalid' }, data: { fullName: 'ThS. Lê Thu Hà', department: 'Khoa Công nghệ thông tin', phone: '0902 345 678' } }),
    gv1: await db.user.create({ data: { email: 'mock.gv1@test.invalid', fullName: 'PGS. Phạm Quốc Bảo', role: 'lecturer', verified: true, passwordHash, schoolId: school.id, department: 'Khoa Khoa học máy tính', phone: '0903 456 789' } }),
  };

  // Students: existing a, b, sv plus 24 mock students.
  const existing = await db.user.findMany({ where: { email: { in: ['a@test.invalid', 'b@test.invalid', 'sv@test.invalid'] } } });
  const students = [];
  for (const u of existing)
    students.push(await db.user.update({ where: { id: u.id }, data: {
      schoolId: school.id, academicYear: 4, department: 'Khoa Thiết kế', studentCode: u.studentCode || '2110' + (100 + students.length),
      birthDate: u.birthDate ?? new Date('2003-05-1' + students.length), phone: u.phone ?? '0912 000 00' + students.length,
      fullName: u.email === 'a@test.invalid' ? 'Nguyễn Hoàng An' : u.email === 'b@test.invalid' ? 'Trần Bảo Bình' : u.fullName,
    } }));
  for (let i = 1; i <= 24; i++) {
    const n = String(i).padStart(2, '0');
    students.push(await db.user.create({ data: {
      email: `mock.sv${n}@test.invalid`, fullName: fullName(), role: 'student', verified: true, passwordHash, schoolId: school.id,
      studentCode: '2110' + (200 + i), academicYear: 1 + (i % 4), department: pick(['Khoa Thiết kế', 'Khoa Công nghệ thông tin', 'Khoa Khoa học máy tính']),
      birthDate: new Date(Date.UTC(2002 + (i % 4), i % 12, 1 + (i % 27))), phone: `09${String(10000000 + i * 137531).slice(0, 8)}`,
    } }));
  }
  const featured = students.slice(0, 3); // a, b, sv are in every class

  const stats = { classes: 0, lessons: 0, assignments: 0, submissions: 0, attempts: 0, messages: 0, meetings: 0 };
  for (const c of COURSES) {
    const lecturer = lecturers[c.lecturer];
    const members = [...featured, ...sample(students.slice(3), 14)];
    const pending = sample(students.slice(3).filter((s) => !members.includes(s)), 3);
    const cls = await db.class.create({ data: {
      code: c.code + CODE_SUFFIX, courseCode: c.code, name: c.name, subject: c.subject, semester: 'HK1 2026–2027',
      room: c.room, scheduleText: c.schedule, lecturerId: lecturer.id, autoJoin: false,
      description: `Học phần ${c.name} giúp sinh viên nắm vững kiến thức nền tảng và thực hành qua đồ án nhóm.`,
      enrollments: { create: [
        ...members.map((s) => ({ studentId: s.id, status: 'active' })),
        ...pending.map((s) => ({ studentId: s.id, status: 'pending' })),
      ] },
    } });
    stats.classes++;
    await db.lecturerNote.create({ data: { classId: cls.id, studentId: members[3].id, content: 'Tích cực phát biểu, cần cải thiện phần trình bày báo cáo.' } });

    // Chapters, lessons, progress, notes, Q&A
    let chapterPos = 0, lessonOrder = 0;
    const allLessons = [];
    for (const [chapterTitle, titles] of Object.entries(c.chapters)) {
      const chapter = await db.chapter.create({ data: { classId: cls.id, title: chapterTitle, position: chapterPos++ } });
      for (const title of titles) {
        lessonOrder++;
        const future = chapterPos === 3 && title === titles[2];
        const lesson = await db.lesson.create({ data: {
          chapterId: chapter.id, title, kind: 'reading', order: lessonOrder, notified: true,
          content: reading(title, chapterTitle, c.name), publishAt: future ? at(7) : at(-60 + lessonOrder * 5),
        } });
        stats.lessons++;
        if (!future) allLessons.push(lesson);
      }
    }
    for (const s of members) {
      const reach = Math.floor(rand() * allLessons.length) + (featured.includes(s) ? 3 : 0);
      for (const [i, l] of allLessons.entries()) {
        if (i > reach) break;
        const completed = i < reach;
        await db.progress.create({ data: { lessonId: l.id, studentId: s.id, seconds: 120 + Math.floor(rand() * 900), completed, completedAt: completed ? at(-50 + i * 4) : null } });
      }
    }
    for (const s of featured)
      for (const l of allLessons.slice(0, 2))
        await db.note.create({ data: { lessonId: l.id, studentId: s.id, seconds: 60 + Math.floor(rand() * 300), content: `Ghi chú: ý chính của "${l.title}" cần ôn lại trước buổi kiểm tra.` } });
    for (const l of allLessons.slice(0, 3)) {
      const asker = pick(members);
      const q = await db.question.create({ data: { lessonId: l.id, authorId: asker.id, content: `Thầy/cô có thể giải thích thêm phần ví dụ trong bài "${l.title}" không ạ?`, createdAt: at(-20) } });
      const ans = await db.answer.create({ data: { questionId: q.id, authorId: lecturer.id, accepted: true, content: 'Em xem lại mục "Nội dung chính", ví dụ minh hoạ cách áp dụng vào ứng dụng học trực tuyến nhé.', createdAt: at(-19) } });
      const ans2 = await db.answer.create({ data: { questionId: q.id, authorId: pick(members).id, content: 'Mình nghĩ nên xem thêm slide tuần trước, có ví dụ tương tự.', createdAt: at(-18) } });
      for (const v of sample(members, 5)) await db.vote.create({ data: { answerId: ans.id, userId: v.id } });
      for (const v of sample(members, 2)) await db.vote.create({ data: { answerId: ans2.id, userId: v.id } });
    }

    // Announcements
    const posts = [
      { title: 'Chào mừng đến với học phần', content: `Chào các bạn! Đề cương và lịch học của học phần ${c.name} đã được cập nhật. Các bạn đọc kỹ trước buổi đầu tiên.`, pinned: true, publishAt: at(-60) },
      { title: 'Nhắc hạn nộp bài tập 1', content: 'Bài tập 1 sẽ hết hạn vào cuối tuần này. Các bạn nộp đúng hạn để được chấm sớm.', publishAt: at(-25) },
      { title: 'Thay đổi phòng học tuần sau', content: `Buổi học tuần sau chuyển sang phòng ${c.room.replace(/\d$/, '9')}. Các bạn lưu ý.`, publishAt: at(-3) },
      { title: 'Thông báo kiểm tra giữa kỳ', content: 'Bài kiểm tra giữa kỳ sẽ diễn ra trực tuyến, thời gian làm bài 30 phút.', publishAt: at(5), reminder: null },
    ];
    for (const p of posts) {
      const a = await db.announcement.create({ data: { classId: cls.id, notified: p.publishAt < new Date(), createdAt: p.publishAt, ...p } });
      if (p.publishAt < new Date()) {
        for (const s of sample(members, 10)) await db.announcementRead.create({ data: { announcementId: a.id, studentId: s.id } });
        for (const s of sample(members, 2)) await db.comment.create({ data: { announcementId: a.id, authorId: s.id, content: pick(['Em đã nhận được thông tin ạ.', 'Cảm ơn thầy/cô!', 'Dạ em sẽ chuẩn bị ạ.']), createdAt: new Date(p.publishAt.getTime() + HOUR) } });
      }
    }

    // Assignments
    const defaults = { late: false, resubmit: false, published: true, duration: 30, attemptsAllowed: 1, released: false, showKeys: false, questions: [] };
    const essayDone = await db.assignment.create({ data: { ...defaults, classId: cls.id, kind: 'essay', title: 'Bài tập 1: Phân tích ứng dụng hiện có', instructions: 'Chọn một ứng dụng học trực tuyến, phân tích 5 vấn đề trải nghiệm và đề xuất cải thiện. Nộp file PDF hoặc link Figma.', opensAt: at(-40), dueAt: at(-20), createdAt: at(-40) } });
    const essayOpen = await db.assignment.create({ data: { ...defaults, classId: cls.id, kind: 'essay', resubmit: true, late: true, title: 'Bài tập 2: Wireframe màn hình chính', instructions: 'Thiết kế wireframe cho 3 màn hình chính của ứng dụng nhóm. Đính kèm link Figma.', opensAt: at(-7), dueAt: at(6), createdAt: at(-7) } });
    await db.assignment.create({ data: { ...defaults, classId: cls.id, kind: 'essay', published: false, title: 'Đồ án cuối kỳ (bản nháp)', instructions: 'Đề bài đồ án cuối kỳ, chưa công bố.', opensAt: at(20), dueAt: at(50) } });
    const quizDone = await db.assignment.create({ data: { ...defaults, classId: cls.id, kind: 'quiz', attemptsAllowed: 2, released: true, releasedAt: at(-9), showKeys: true, title: 'Kiểm tra nhanh tuần 3', instructions: 'Làm bài trắc nghiệm trong 15 phút.', duration: 15, questions: QUIZ, opensAt: at(-14), dueAt: at(-10), createdAt: at(-14) } });
    await db.assignment.create({ data: { ...defaults, classId: cls.id, kind: 'quiz', attemptsAllowed: 3, title: 'Kiểm tra giữa kỳ', instructions: 'Bài kiểm tra giữa kỳ gồm 5 câu, được làm tối đa 3 lần.', questions: QUIZ, opensAt: at(-1), dueAt: at(10), createdAt: at(-2) } });
    stats.assignments += 5;
    await db.lesson.update({ where: { id: allLessons[2].id }, data: { assignmentId: essayDone.id } });

    for (const s of members) {
      if (chance(0.9)) {
        const late = chance(0.15);
        const sub = await db.submission.create({ data: { assignmentId: essayDone.id, studentId: s.id, requestId: 'mock-' + s.id, content: 'Em gửi bài phân tích ứng dụng, link Figma đính kèm ạ.', link: 'https://www.figma.com/file/mock-' + s.id.slice(0, 8), late, createdAt: at(late ? -19 : -22) } });
        stats.submissions++;
        const score = Math.round((6 + rand() * 4) * 10) / 10;
        await db.grade.create({ data: { submissionId: sub.id, authorId: lecturer.id, score, state: 'draft', feedback: '', createdAt: at(-16) } });
        await db.grade.create({ data: { submissionId: sub.id, authorId: lecturer.id, score, state: 'published', feedback: score >= 8 ? 'Bài làm tốt, phân tích có chiều sâu.' : 'Cần bổ sung dẫn chứng và đề xuất cụ thể hơn.', createdAt: at(-15) } });
      }
      if (chance(0.4)) {
        await db.submission.create({ data: { assignmentId: essayOpen.id, studentId: s.id, requestId: 'mock2-' + s.id, content: 'Wireframe 3 màn hình: Trang chủ, Khoá học, Hồ sơ.', link: 'https://www.figma.com/file/wf-' + s.id.slice(0, 8), late: false, createdAt: at(-1) } });
        stats.submissions++;
      } else if (featured.includes(s)) {
        await db.essayDraft.create({ data: { assignmentId: essayOpen.id, studentId: s.id, content: 'Bản nháp: đã xong màn hình Trang chủ, đang làm màn hình Khoá học...' } });
      }
      if (chance(0.85)) {
        const tries = chance(0.4) ? 2 : 1;
        for (let n = 1; n <= tries; n++) {
          const answers = QUIZ.map((q) => (chance(0.7) ? q.key : q.type === 'short' ? ['UI'] : [q.options.find((o) => !q.key.includes(o))]));
          const correct = QUIZ.filter((q, i) => answers[i].length === q.key.length && answers[i].every((v) => q.key.includes(v))).length;
          const startedAt = at(-13 + n);
          await db.attempt.create({ data: { assignmentId: quizDone.id, studentId: s.id, number: n, snapshot: QUIZ, answers, startedAt, expiresAt: new Date(startedAt.getTime() + 15 * MIN), finishedAt: new Date(startedAt.getTime() + 11 * MIN), score: Math.round((correct * 1000) / QUIZ.length) / 100 } });
          stats.attempts++;
        }
      }
    }

    // Meetings, attendance, leave requests, calendar events
    const weekday = { UX301: 1, UI302: 3, MOB303: 2, HCI304: 5 }[c.code];
    const base = new Date(); base.setHours(c.code === 'UI302' ? 13 : c.code === 'MOB303' ? 9 : 7, 30, 0, 0);
    base.setDate(base.getDate() - ((base.getDay() - weekday + 7) % 7) - 7 * 6);
    for (let w = 0; w < 10; w++) {
      const startsAt = new Date(base.getTime() + w * 7 * DAY);
      const endsAt = new Date(startsAt.getTime() + 150 * MIN);
      const past = endsAt.getTime() < now;
      const meeting = await db.meeting.create({ data: { classId: cls.id, title: `Buổi ${w + 1}: ${Object.values(c.chapters).flat()[w % 9]}`, startsAt, endsAt, agenda: 'Ôn bài cũ, học lý thuyết, thực hành nhóm.', meetingUrl: w % 3 === 2 ? 'https://meet.google.com/abc-defg-hij' : null } });
      stats.meetings++;
      await db.event.create({ data: { ownerId: lecturer.id, classId: cls.id, title: meeting.title, startsAt, endsAt } });
      if (past)
        for (const s of members)
          await db.attendance.create({ data: { meetingId: meeting.id, studentId: s.id, status: chance(0.82) ? 'present' : pick(['absent', 'late', 'excused']) } });
      if (w === 7) {
        const s = featured[0];
        await db.leave.create({ data: { meetingId: meeting.id, studentId: s.id, reason: 'Em xin phép nghỉ vì có lịch khám sức khoẻ.', status: 'pending', submittedAt: at(-1) } });
      }
      if (w === 4) {
        await db.leave.create({ data: { meetingId: meeting.id, studentId: members[4].id, reason: 'Em bị ốm, có giấy xác nhận của bệnh viện.', status: 'approved', submittedAt: new Date(startsAt.getTime() - DAY), feedback: 'Đã duyệt, em nhớ xem lại bài.' } });
        await db.leave.create({ data: { meetingId: meeting.id, studentId: members[5].id, reason: 'Em bận việc gia đình.', status: 'rejected', submittedAt: new Date(startsAt.getTime() - DAY), feedback: 'Lý do chưa rõ ràng.' } });
      }
    }

    // Chat: class group + direct messages with the lecturer
    const group = await db.conversation.create({ data: { classId: cls.id, key: cls.id + ':group', group: true, participants: { create: [{ userId: lecturer.id }, ...featured.map((s) => ({ userId: s.id }))] } } });
    const lines = [
      [lecturer, 'Chào cả lớp, các bạn có thắc mắc gì về bài tập 2 cứ hỏi ở đây nhé.'],
      [members[3], 'Thầy/cô ơi, wireframe có cần làm cả bản tablet không ạ?'],
      [lecturer, 'Chỉ cần bản điện thoại là đủ nhé.'],
      [members[5], 'Nhóm em nộp chung một link được không ạ?'],
      [lecturer, 'Được, nhưng mỗi bạn vẫn phải bấm nộp bài trên hệ thống.'],
      [featured[0], 'Dạ em cảm ơn ạ!'],
    ];
    for (const [i, [sender, content]] of lines.entries()) {
      await db.message.create({ data: { conversationId: group.id, senderId: sender.id, clientMessageId: `mock-${i}`, content, createdAt: at(-2, i), pinned: i === 4 } });
      stats.messages++;
    }
    for (const s of featured) {
      const ids = [s.id, lecturer.id].sort();
      const dm = await db.conversation.create({ data: { classId: cls.id, key: cls.id + ':' + ids.join(':'), group: false, participants: { create: ids.map((userId) => ({ userId })) } } });
      const dmLines = [[s, 'Em chào thầy/cô, em muốn hỏi về điểm bài tập 1 ạ.'], [lecturer, 'Em xem nhận xét trong bài nhé, có gì thắc mắc thì hỏi tiếp.'], [s, 'Dạ em hiểu rồi ạ, em cảm ơn.']];
      for (const [i, [sender, content]] of dmLines.entries()) {
        await db.message.create({ data: { conversationId: dm.id, senderId: sender.id, clientMessageId: `mock-dm-${i}`, content, createdAt: at(-1, i) } });
        stats.messages++;
      }
    }

    // Notifications for featured students
    for (const s of featured) {
      const items = [
        ['grade', 'Bài tập 1 đã có điểm', `/assignments/essay/${essayDone.id}`, true],
        ['quiz', 'Kết quả kiểm tra nhanh tuần 3 đã công bố', `/assignments/quiz/${quizDone.id}`, false],
        ['due', 'Bài tập 2 sắp đến hạn', `/assignments/essay/${essayOpen.id}`, false],
        ['lesson', `Bài học mới: ${allLessons[allLessons.length - 1].title}`, `/lessons/reading/${allLessons[allLessons.length - 1].id}`, false],
      ];
      for (const [i, [k, title, path, read]] of items.entries())
        await db.notification.create({ data: { userId: s.id, event: `mock:${cls.id}:${k}`, title: `[${c.code}] ${title}`, path, read, createdAt: at(-i - 1) } });
    }
  }

  // Question bank for every lecturer
  for (const lecturer of Object.values(lecturers))
    for (const data of BANK) await db.bankItem.create({ data: { ownerId: lecturer.id, data } });

  // Personal calendar events
  for (const s of featured) {
    await db.event.create({ data: { ownerId: s.id, title: '[Mock] Họp nhóm đồ án', startsAt: at(2, 2), endsAt: at(2, 4) } });
    await db.event.create({ data: { ownerId: s.id, title: '[Mock] Ôn thi giữa kỳ', startsAt: at(4, 1), endsAt: at(4, 3) } });
  }
  console.log('Mock data created:', stats);
  console.log(`Students: a@, b@, sv@test.invalid plus mock.sv01–24@test.invalid. Lecturers: x@, y@, mock.gv1@test.invalid.`);
  console.log(`Password for mock.* and sv@ accounts: ${PASSWORD}. a@, b@, x@, y@ keep SEED_PASSWORD.`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
