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
  hint: 'Con người      → Vấn đề      → Giải pháp',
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
  hint: '“Đặt mình vào vị trí của người dùng để hiểu cảm xúc và nhu cầu của họ là bước _____ trong tư duy thiết kế.”',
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
  const lessons = [];
  for (let order = 1; order <= 24; order++) {
    const unit = order <= 5 ? 'Chương 1 · Nền tảng UI/UX' : 'Chương 2 · Tư duy thiết kế';
    const chapter = await db.chapter.upsert({
      where: { classId_title: { classId, title: unit } },
      update: {},
      create: { classId, title: unit },
    });
    const key = { chapterId: chapter.id, order };
    const prior = await db.lesson.findFirst({ where: key });
    const data = {
      ...key,
      title:
        { 6: 'Thấu cảm với người dùng', 7: title, 8: 'Xác định vấn đề', 9: 'Tu_duy_thiet_ke' }[
          order
        ] ?? 'Bài ' + order,
      kind: order === 7 ? 'video' : order === 9 ? 'pdf' : 'reading',
      content:
        order === 7
          ? 'Thiết kế từ góc nhìn người dùng\n\nKhám phá 5 bước của tư duy thiết kế qua ví dụ ứng dụng đặt đồ ăn. Sau bài học, bạn có thể tìm đúng vấn đề trước khi đề xuất giải pháp.\n\n00:00 · Giới thiệu     01:40 · Thấu cảm\n05:20 · Xác định vấn đề     08:30 · Ý tưởng.'
          : 'Đặt đúng câu hỏi trước khi tìm lời giải\n\nMột vấn đề tốt xuất phát từ nhu cầu thật của người dùng, không phải từ giả định của người thiết kế. Hãy tổng hợp những điều bạn quan sát và nghe được trong buổi phỏng vấn.\n\nQuan sát hành động để hiểu nhu cầu thực tế.\n\nViết tuyên bố vấn đề\n\n> Người dùng + Nhu cầu + Lý do.\n\nMinh cần chọn món nhanh vì giờ nghỉ trưa ngắn.',
      publishAt: new Date('2026-10-14T08:00:00+07:00'),
      notified: true,
    };
    const row = prior
      ? await db.lesson.update({ where: { id: prior.id }, data })
      : await db.lesson.create({ data });
    lessons.push(row);
    if (order <= 8) {
      const pair = { lessonId: row.id, studentId: student.id };
      const progress = { seconds: order === 7 ? 100 : 0, completed: order <= 6 };
      await db.progress.upsert({
        where: { studentId_lessonId: pair },
        create: { ...pair, ...progress },
        update: progress,
      });
    }
  }
  for (const [seconds, content] of [
    [100, 'Thấu cảm: hỏi về trải nghiệm thực tế, không hỏi người dùng muốn tính năng gì.'],
    [
      320,
      'Tuyên bố vấn đề gồm người dùng, nhu cầu và lý do. Tìm nguyên nhân thay vì chỉ nhìn biểu hiện.',
    ],
  ]) {
    const key = { studentId: student.id, lessonId: lessons[6].id, seconds };
    const note = await db.note.findFirst({ where: key });
    const data = { ...key, content, updatedAt: new Date('2026-10-14T01:00:00Z') };
    if (note) await db.note.update({ where: { id: note.id }, data });
    else await db.note.create({ data });
  }
  async function task(label, closed = false, essay = false) {
    const prior = await db.assignment.findFirst({ where: { classId, title: label } });
    const data = {
      classId,
      title: label,
      kind: essay ? 'essay' : 'quiz',
      instructions: '• Gồm câu một đáp án, nhiều đáp án và điền từ.',
      questions: essay ? [] : questions,
      opensAt: new Date('2026-10-15T08:00:00+07:00'),
      dueAt: closed ? new Date('2026-10-15T22:00:00+07:00') : new Date(Date.now() + 86400000),
      late: essay,
      resubmit: essay,
      published: !essay,
      duration: 25,
      attemptsAllowed: 1,
      released: false,
      showKeys: false,
    };
    return prior
      ? db.assignment.update({ where: { id: prior.id }, data })
      : db.assignment.create({ data });
  }
  const essay = await task('Phác thảo chân dung người dùng', true, true);
  const today = await task('Phác thảo chân dung người dùng · Bản 1', false, true);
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
    essay,
    today,
    attempt,
    sessions,
    lessons,
    announcement,
    course: courses[0],
  };
}

async function gradeFixtures(db) {
  const campus = 'Đại học Việt – Hàn (VKU)';
  const school = await db.school.upsert({
    where: { name: campus },
    create: { name: campus, city: 'Đà Nẵng', level: 'Đại học' },
    update: {},
  });
  const passwordHash = await hash(process.env.SEED_PASSWORD);
  async function actor(role, fullName) {
    const email = 'phase14-grades-' + role + '@test.invalid';
    const data = {
      email,
      passwordHash,
      role,
      fullName,
      verified: true,
      schoolId: school.id,
      department: 'Thiết kế UX/UI',
    };
    return db.user.upsert({ where: { email }, update: data, create: data });
  }
  const student = await actor('student', 'Nguyễn Minh Anh');
  const teacher = await actor('lecturer', 'Lý Quỳnh Trân');
  const studentId = student.id;
  const october = (day) => new Date(Date.UTC(2026, 9, day, 10));
  const courses = [];
  for (const [i, label] of [
    name,
    'Figma từ con số 0',
    'Tiếng Anh giao tiếp',
    'Học phần mới',
  ].entries()) {
    const code = 'GRADE00' + i;
    const cls = await db.class.upsert({
      where: { code },
      update: {},
      create: {
        code,
        name: label,
        lecturerId: teacher.id,
        subject: 'Thiết kế',
        semester: 'Học kỳ ' + (i === 3 ? 'II' : 'I') + ' · 2026–2027',
        createdAt: october(1 - i),
      },
    });
    assert.equal(cls.lecturerId, teacher.id);
    courses.push(cls);
    const classId = cls.id;
    await db.enrollment.createMany({
      data: [{ studentId, classId, status: 'active' }],
      skipDuplicates: true,
    });
    if (i === 3) continue;
    for (let j = 0; j < [10, 7, 7][i]; j++) {
      const quiz = i === 0 && j === 2;
      const title = quiz
        ? 'Tư duy thiết kế'
        : j === 0
          ? 'Bài tập · Thấu cảm'
          : j === 1
            ? 'Phác thảo chân dung người dùng'
            : 'Bài tập ' + (j + 1);
      const createdAt = october([8, 10, 15][j] ?? j + 1);
      const score = [
        [7.5, 8.2, 8],
        [8.8, 8.8, 8.8],
        [7.9, 7.9, 7.9],
      ][i][j];
      const late = i === 0 ? j === 6 || j === 7 : i === 1 && j === 4;
      const key = { classId, title };
      const work =
        (await db.assignment.findFirst({ where: key })) ??
        (await db.assignment.create({
          data: {
            ...key,
            kind: quiz ? 'quiz' : 'essay',
            instructions: 'Nghiên cứu và trình bày kết quả.',
            published: true,
            opensAt: october(1),
            dueAt: late ? october(j) : october(25),
            late,
            resubmit: false,
            duration: 25,
            attemptsAllowed: 1,
            released: quiz,
            releasedAt: quiz ? createdAt : null,
            showKeys: quiz,
            questions: quiz ? questions : [],
          },
        }));
      if (j >= [8, 5, 5][i]) continue;
      const workKey = { assignmentId: work.id, studentId };
      if (quiz) {
        const id = { ...workKey, number: 1 };
        await db.attempt.upsert({
          where: { assignmentId_studentId_number: id },
          update: {},
          create: {
            ...id,
            score,
            snapshot: questions,
            answers: questions.map((q, k) => (k < 16 ? q.key : [])),
            startedAt: new Date(+createdAt - 1200000),
            expiresAt: new Date(+createdAt + 300000),
            finishedAt: createdAt,
          },
        });
      } else {
        const id = { ...workKey, requestId: 'grade-review' };
        await db.submission.upsert({
          where: { assignmentId_studentId_requestId: id },
          update: {},
          create: {
            ...id,
            content: 'Bài làm của Minh Anh',
            late,
            createdAt,
            ...(score === undefined
              ? {}
              : {
                  grades: {
                    create: {
                      score,
                      authorId: teacher.id,
                      state: 'published',
                      feedback: 'Tốt',
                      createdAt,
                    },
                  },
                }),
          },
        });
      }
    }
  }
  const classId = courses[0].id;
  const key = { classId, title: 'Chương 1' };
  const chapter = await db.chapter.upsert({
    where: { classId_title: key },
    update: {},
    create: key,
  });
  for (let j = 0; j < 24; j++) {
    const key = { chapterId: chapter.id, order: j + 1 };
    if (await db.lesson.findFirst({ where: key })) continue;
    await db.lesson.create({
      data: {
        ...key,
        kind: 'reading',
        title: 'Bài ' + (j + 1),
        content: 'Tư duy thiết kế',
        publishAt: october(1),
        ...(j < 18
          ? { progress: { create: { studentId, completed: true, completedAt: october(8) } } }
          : {}),
      },
    });
  }
  for (let j = 0; j < 8; j++) {
    const key = { classId, startsAt: october(j + 1) };
    if (!(await db.meeting.findFirst({ where: key })))
      await db.meeting.create({
        data: {
          ...key,
          title: 'Buổi ' + (j + 1),
          endsAt: new Date(+key.startsAt + 5400000),
          attendance: { create: { studentId, status: 'present' } },
        },
      });
  }
  return student;
}

async function lecturerFixtures(db, rosterOnly = false) {
  const campus = 'Đại học Việt – Hàn (VKU)';
  const school = await db.school.upsert({
    where: { name: campus },
    create: { name: campus, city: 'Đà Nẵng', level: 'Đại học' },
    update: {},
  });
  const passwordHash = await hash(process.env.SEED_PASSWORD);
  async function actor(tag) {
    const email = 'phase14-lecturer-' + tag + '@test.invalid';
    const data = {
      email,
      passwordHash,
      role: 'lecturer',
      fullName: 'cô Trân',
      verified: true,
      schoolId: school.id,
      department: 'Thiết kế UX/UI',
    };
    return db.user.upsert({ where: { email }, update: data, create: data });
  }
  if (rosterOnly) {
    const teacher = await actor('roster');
    const code = 'VISROLE1';
    const cls = await db.class.upsert({
      where: { code }, update: {}, create: {
        code, lecturerId: teacher.id, name: 'Toán cao cấp', subject: 'Toán cao cấp',
        courseCode: 'MAT101.01', semester: '2026–2027', room: 'A201',
      },
    });
    assert.equal(cls.lecturerId, teacher.id);
    const classId = cls.id;
    const roster = Array.from({ length: 43 }, (_, i) => ({
      email: 'phase14-roster-' + i + '@test.invalid',
      fullName: i === 0 ? 'Nguyễn Minh Anh' : i === 40 ? 'Nguyễn Hải Yến' : i === 41 ? 'Trịnh Đức Anh'
        : 'Trần Sinh Viên ' + String(i).padStart(2, '0'),
      studentCode: 'SV' + String(i + 1).padStart(3, '0'), passwordHash, verified: true,
      schoolId: school.id, role: 'student',
    }));
    await db.user.createMany({ data: roster, skipDuplicates: true });
    const students = await db.user.findMany({ where: { email: { in: roster.map(r => r.email) } } });
    const members = roster.map((r, i) => ({
      classId, studentId: students.find(s => s.email === r.email).id, status: i < 40 ? 'active' : 'pending',
    }));
    await db.enrollment.createMany({ data: members, skipDuplicates: true });
    await db.enrollment.updateMany({ where: { classId, studentId: { in: members.slice(40).map(m => m.studentId) } },
      data: { status: 'pending' } });
    const studentId = members[0].studentId;
    const note = 'Minh Anh tích cực phát biểu. Cần luyện thêm phần ứng dụng hàm số bậc hai.';
    await db.lecturerNote.upsert({ where: { classId_studentId: { classId, studentId } },
      create: { classId, studentId, content: note }, update: { content: note } });
    const date = i => new Date(Date.UTC(2026, 8, i + 1, 1));
    await db.meeting.createMany({ skipDuplicates: true, data: Array.from({ length: 25 }, (_, i) => ({
      classId, startsAt: date(i), endsAt: new Date(+date(i) + 2700000), title: 'Buổi ' + (i + 1),
    })) });
    const meetings = await db.meeting.findMany({ where: { classId }, orderBy: { startsAt: 'asc' } });
    await db.attendance.createMany({ skipDuplicates: true, data: meetings.map((m, i) => ({
      meetingId: m.id, studentId, status: i < 23 ? 'present' : 'absent',
    })) });
    if (!await db.assignment.count({ where: { classId } })) {
      for (let i = 0; i < 5; i++) await db.assignment.create({ data: {
        classId, title: 'Bài ' + (i + 1), kind: 'essay', published: true,
        opensAt: date(1), dueAt: date(20), duration: 25, attemptsAllowed: 1,
        late: false, resubmit: false, released: false, showKeys: false, instructions: 'Hàm số', questions: [],
        ...(i >= 3 ? {} : { submissions: { create: {
          studentId, requestId: 'review', late: false, content: 'Bài làm', createdAt: date(12),
          grades: { create: { score: 8.5, authorId: teacher.id, state: 'published', feedback: 'Tốt' } },
        } } }),
      } });
    }
    return { teacher, classId, studentId, note };
  }
  const empty = await actor('empty');
  const teacher = await actor('catalog');
  const creator = await actor('create-' + Date.now());
  const names = ['MAT101.01 – Toán cao cấp', 'PHY101.02 – Vật lý đại cương'];
  const date = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  for (let i = 3; i >= 0; i--) {
    const code = 'VISLEC' + i;
    const archived = i > 1;
    const data = {
      name: names[i % 2], lecturerId: teacher.id, archived,
      room: i % 2 ? 'B102' : 'A201', subject: names[i % 2].split(' – ')[1],
      semester: archived ? '2025–2026' : '2026–2027',
    };
    const cls = await db.class.upsert({ where: { code }, create: { ...data, code }, update: data });
    if (archived) continue;
    const startsAt = new Date(date + (i ? 'T09:20' : 'T07:30') + ':00+07:00');
    const endsAt = new Date(startsAt.getTime() + 45 * 60000);
    const agenda = i ? 'Dao động điều hòa' : 'Hàm số bậc hai';
    const title = i ? 'Vật lý đại cương · PHY101.02' : 'Toán cao cấp · MAT101.01';
    await db.meeting.upsert({
      where: { classId_startsAt: { classId: cls.id, startsAt } },
      create: { classId: cls.id, title, startsAt, endsAt, agenda }, update: { title, endsAt, agenda },
    });
  }
  return { teacher, creator, empty, names };
}

async function lessonManagementFixtures(db) {
  const campus = 'Đại học Việt – Hàn (VKU)';
  const school = await db.school.upsert({where:{name:campus},create:{name:campus,city:'Đà Nẵng',level:'Đại học'},update:{}});
  const passwordHash = await hash(process.env.SEED_PASSWORD);
  const profile = { schoolId:school.id, passwordHash, verified:true };
  const email = 'phase14-author@test.invalid';
  const teacher = await db.user.upsert({where:{email},create:{...profile,email,fullName:'Lý Quỳnh Trần',role:'lecturer'},update:profile});
  const courses = [];
  for (const [i,name] of ['Giải tích 1 – Nhóm 02','Đại số tuyến tính – Nhóm 01','Giải tích 1 – Nhóm 03','Giải tích 1 – Nhóm 04'].entries()) {
    const code = 'VISLESS'+i;
    const cls = await db.class.upsert({where:{code},create:{code,name,lecturerId:teacher.id,subject:name,semester:'2026–2027'},update:{}});
    assert.equal(cls.lecturerId,teacher.id);
    courses.push(cls);
  }
  const course = courses[0], classId=course.id;
  const emails = Array.from({length:60},(_,i)=>'phase14-author-s'+i+'@test.invalid');
  await db.user.createMany({data:emails.map((email,i)=>({...profile,email,fullName:'Sinh viên '+i})),skipDuplicates:true});
  const students = await db.user.findMany({where:{email:{in:emails}},orderBy:{email:'asc'}});
  for (const [i,count] of [60,0,58,55].entries()) {
    if(count) await db.enrollment.createMany({data:students.slice(0,count).map(s=>({classId:courses[i].id,studentId:s.id,status:'active'})),skipDuplicates:true});
  }
  const chapterNames=['Chương 1 · Giới hạn và liên tục','Chương 2 · Đạo hàm và vi phân'];
  const chapters=[];
  for(const [position,title] of chapterNames.entries()){
    chapters.push(await db.chapter.upsert({where:{classId_title:{classId,title}},create:{classId,title,position},update:{position}}));
  }
  const lessons=[];
  for (const [i,title] of ['Khái niệm giới hạn dãy số','Giới hạn hàm số một biến','Định nghĩa đạo hàm'].entries()){
    const chapterId=chapters[i===2?1:0].id;
    const old=await db.lesson.findFirst({where:{chapterId,title}});
    const data={title,chapterId,order:i+1,kind:i===1?'reading':'video',content:'Sinh viên nắm được định nghĩa đạo hàm tại một điểm, hiểu ý nghĩa hình học và vật lý của đạo hàm.',
      publishAt:[new Date('2026-01-01'),new Date('2099-10-20T07:00:00+07:00'),null][i],notified:i===0};
    lessons.push(old ? await db.lesson.update({where:{id:old.id},data}):await db.lesson.create({data}));
  }
  await db.progress.createMany({data:students.slice(0,45).map(s=>({lessonId:lessons[0].id,studentId:s.id,seconds:60})),skipDuplicates:true});
  return {teacher,course,courses,chapters,lessons};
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
    const focused = ['--preview','--publish','--captions','--upload','--editor','--management', '--grades', '--lecturer', '--board', '--roster', '--invitations', '--teaching', '--announcements', '--classes'].some((flag) => process.argv.includes(flag));
    const fixture = focused ? null : await fixtures(app.get(Db));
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
    async function invitations() {
      const db = app.get(Db);
      const { creator, names } = await lecturerFixtures(db);
      const { workbook } = backend('./dist/exports');
      const cls = await db.class.create({ data: {
        code: require('node:crypto').randomBytes(5).toString('hex').toUpperCase(),
        name: names[0], lecturerId: creator.id, semester: '2026–2027', subject: 'Toán cao cấp',
      } });
      const classId = cls.id;
      const students = Array.from({ length: 39 }, (_, i) => ({
        email: 'invite-' + (i === 38 ? classId : i) + '@test.invalid', fullName: 'Học viên ' + (i + 1),
        phone: i ? null : '0987162301', verified: true, role: 'student',
        passwordHash: creator.passwordHash, schoolId: creator.schoolId,
      }));
      await db.user.createMany({ data: students, skipDuplicates: true });
      const rows = [['Họ tên', 'Email/SĐT'], ...students.slice(0, 38).map(s => [s.fullName, s.phone ?? s.email]),
        ['Chưa đủ', '0912'], ['Trùng', students[0].email]];
      await page.context().clearCookies();
      await login(creator);
      await exact('Vào lớp →').click();
      await button('Sinh viên');
      await exact('+ Thêm sinh viên').click();
      const downloading = page.waitForEvent('download');
      await exact('Tải file mẫu Excel ↓').click();
      const template = await downloading;
      assert.equal(template.suggestedFilename(), 'Danh_sach.xlsx');
      const read = backend('./dist/roster-sheet').rosterSheet;
      assert.deepEqual(await read(require('node:fs').readFileSync(await template.path())), []);
      const choose = page.waitForEvent('filechooser');
      await page.getByLabel('Chọn danh sách Excel', { exact: true }).click();
      await (await choose).setFiles({
        name: 'Danh_sach_MAT101.01.xlsx', buffer: await workbook(rows),
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      await capture('F057', '40 dòng · 38 hợp lệ · 2 dòng cần kiểm tra');
      await exact('Thêm 38 sinh viên').click();
      await capture('F057-error', 'Bỏ qua dòng lỗi');
      assert.equal(await db.enrollment.count({ where: { classId } }), 0);
      await exact('Bỏ qua dòng lỗi').click();
      await page.getByPlaceholder('Ví dụ: minhanh@truong.vn').fill('bad');
      await exact('+ Thêm vào danh sách').click();
      await page.getByLabel('Bỏ dòng 39', { exact: true }).click();
      const manual = students[38];
      await page.getByPlaceholder('Ví dụ: minhanh@truong.vn').fill(manual.email);
      await exact('+ Thêm vào danh sách').click();
      await exact('Thêm 39 sinh viên').click();
      await exact('Sinh viên trong lớp').waitFor();
      assert.equal(await db.enrollment.count({ where: { classId, status: 'invited' } }), 39);
      assert.equal(await db.enrollment.count({ where: { classId, status: 'active' } }), 0);
      await page.context().clearCookies();
      await login(manual);
      await page.goto(base + '/classes');
      const accepted = page.waitForResponse(r => r.url().endsWith('/classes/join') && r.status() === 201);
      await exact('Nhận lời mời').click();
      await accepted;
      assert.equal(await db.enrollment.count({ where: { classId, status: 'active' } }), 1);
    }
    if (process.argv.includes('--invitations')) {
      await invitations();
      assert.deepEqual(errors, []);
      return;
    }
    async function roster() {
      const db = app.get(Db);
      const { teacher, classId, studentId, note } = await lecturerFixtures(db, true);
      await page.context().clearCookies();
      await login(teacher);
      await exact('Vào lớp →').click();
      await button('Sinh viên');
      await capture('F056', 'Nguyễn Minh Anh');
      const search = page.getByPlaceholder('Tìm tên, email hoặc SĐT');
      await search.fill('phase14-roster-0@test.invalid');
      await exact('Nguyễn Minh Anh').waitFor();
      await exact('Trần Sinh Viên 01').waitFor({ state: 'hidden' });
      await search.fill('');
      await exact('Trần Sinh Viên 01').waitFor();
      await exact('Chờ duyệt (3)').click();
      await capture('F056-pending', 'Nguyễn Hải Yến');
      await page.getByText('Từ chối', { exact: true }).last().click();
      await exact('Chờ duyệt (2)').click();
      await page.getByText('Duyệt', { exact: true }).first().click();
      await exact('Tất cả (41)').waitFor();
      await exact('Chờ duyệt (1)').waitFor();
      await page.getByLabel('Tùy chọn Nguyễn Hải Yến', { exact: true }).click();
      await exact('Xóa khỏi lớp học').click();
      await button('Xác nhận');
      await exact('Tất cả (40)').waitFor();
      await exact('Nguyễn Hải Yến').waitFor({ state: 'hidden' });
      await exact('Nguyễn Minh Anh').click();
      await exact('Đã xóa sinh viên khỏi lớp.').waitFor({ state: 'hidden' });
      await exact('8,5').waitFor();
      await capture('F058', '92%');
      const field = page.getByLabel('Ghi chú riêng của giảng viên', { exact: true });
      assert.equal(await field.inputValue(), note);
      await field.fill('Ôn tập thêm vào tuần sau.');
      await exact('Lưu ghi chú riêng').click();
      await exact('Đã lưu ghi chú riêng.').waitFor();
      await page.reload();
      await field.waitFor();
      assert.equal(await field.inputValue(), 'Ôn tập thêm vào tuần sau.');
      await exact('Xem báo cáo').click();
      await exact('Trung bình · 8.50').waitFor();
      assert.equal(await exact('Trần Sinh Viên 01').count(), 0);
      await page.goBack();
      await exact('Nhắn tin').click();
      await page.waitForURL(url => url.pathname.startsWith('/chat/'));
      const chat = await db.conversation.findUniqueOrThrow({
        where: { id: new URL(page.url()).pathname.split('/').at(-1) }, include: { participants: true },
      });
      assert.equal(chat.classId, classId);
      assert.deepEqual(chat.participants.map(p => p.userId).sort(), [teacher.id, studentId].sort());
    }
    if (process.argv.includes('--roster')) {
      await roster();
      assert.deepEqual(errors, []);
      return;
    }
    async function announcements() {
      const db = app.get(Db);
      const { creator } = await lecturerFixtures(db);
      const { studentId } = await lecturerFixtures(db, true);
      const cls = await db.class.create({ data: {
        lecturerId: creator.id, code: require('node:crypto').randomBytes(4).toString('hex').toUpperCase(),
        name: 'Toán cao cấp', subject: 'Toán cao cấp', courseCode: 'MAT101.01', semester: '2026–2027',
        enrollments: { create: [{ studentId, status: 'active' }] },
      } });
      const content = 'Các em ôn tập chương Hàm số và hoàn thành phiếu bài tập trước tiết học tới nhé. Cô sẽ giải đáp những câu hỏi khó trên lớp.';
      const input = label => page.getByLabel(label, { exact: true }).and(page.locator(':not([inert] *)')).last();
      await page.context().clearCookies();
      await page.clock.setFixedTime(new Date('2026-10-14T08:00:00+07:00'));
      await login(creator);
      await exact('Vào lớp →').click();
      await exact('Đăng bài').click();
      await button('Đăng');
      await exact('Vui lòng nhập nội dung.').waitFor();
      await input('Nội dung').fill(content);
      await exact('Vui lòng nhập nội dung.').waitFor({ state: 'hidden' });
      await capture('F062', 'Gửi điều cần nhắn');
      await input('Hẹn giờ đăng').click();
      await capture('F062-scheduled', 'Đăng lúc 07:00, 15/10');
      await input('Ngày đăng').fill('31/02/2030');
      await button('Hẹn giờ');
      await exact('Chọn ngày DD/MM/YYYY và giờ HH:mm trong tương lai (giờ Việt Nam).').waitFor();
      const year = new Date().getFullYear() + 1;
      await input('Ngày đăng').fill('15/10/' + year);
      await button('Hẹn giờ');
      await exact('Đăng bài').waitFor();
      const scheduled = await db.announcement.findFirstOrThrow({ where: { classId: cls.id } });
      assert.equal(scheduled.content, content);
      assert.equal(scheduled.publishAt.toISOString(), year + '-10-15T00:00:00.000Z');
      assert(scheduled.pinned && !scheduled.notified && !scheduled.commentsDisabled);
      await page.clock.setFixedTime(new Date());
      await exact('Đăng bài').click();
      await input('Nội dung').fill('Bài tập riêng. Hoàn thành trước buổi học.');
      await input('Tắt bình luận').click();
      await input('Ghim thông báo').click();
      await exact('Từng sinh viên').click();
      await button('Đăng');
      await exact('Vui lòng chọn sinh viên.').waitFor();
      await exact('Nguyễn Minh Anh · SV001').click();
      await exact('Đã chọn 1 sinh viên').waitFor();
      const pick = page.waitForEvent('filechooser');
      await button('Thêm ảnh hoặc tài liệu đính kèm');
      await (await pick).setFiles('assets/images/favicon.png');
      await exact('favicon.png').waitFor();
      await button('Đăng');
      await exact('Bài tập riêng').waitFor();
      const post = await db.announcement.findFirstOrThrow({ where: { classId: cls.id, title: 'Bài tập riêng' } });
      assert.deepEqual(post.recipientIds, [studentId]);
      assert(post.notified && post.commentsDisabled && !post.pinned);
      assert.equal(await db.attachment.count({where: {kind: 'announcement', resourceId: post.id, status: 'ready'}}), 1);
      await page.context().clearCookies();
      await login(await db.user.findUniqueOrThrow({ where: { id: studentId } }));
      await page.goto(base + '/class/' + cls.id);
      await exact('Bài tập riêng').click();
      await exact('Đã tắt bình luận').waitFor();
      assert.equal(await page.getByPlaceholder('Viết bình luận cho lớp...').count(), 0);
      await exact('favicon.png').click();
      await page.locator('img[src^="blob:"]').last().waitFor();
    }
    if (process.argv.includes('--announcements')) {
      await announcements();
      assert.deepEqual(errors, []);
      return;
    }
    async function teaching() {
      const db = app.get(Db);
      const { creator } = await lecturerFixtures(db);
      const { classId } = await lecturerFixtures(db, true);
      const members = await db.enrollment.findMany({
        where: { classId, status: 'active' }, include: { student: true }, orderBy: { student: { studentCode: 'asc' } },
      });
      assert.equal(members.length, 40);
      const cls = await db.class.create({ data: {
        lecturerId: creator.id, code: require('node:crypto').randomBytes(4).toString('hex').toUpperCase(),
        name: 'Toán cao cấp', subject: 'Toán cao cấp', courseCode: 'MAT101.01', semester: '2026–2027', room: 'A201',
        enrollments: { create: members.map(({ studentId }) => ({ studentId, status: 'active' })) },
      } });
      const meetings = {};
      for (const day of [14, 12, 9, 7, 15, 16]) {
        const startsAt = new Date(Date.UTC(2026, 9, day, 0, 30));
        meetings[day] = await db.meeting.create({ data: {
          classId: cls.id, startsAt, endsAt: new Date(+startsAt + 2700000), title: 'Tiết 1',
        } });
      }
      for (const [day, statuses] of [
        [14, ['absent', 'absent', 'late', 'excused']], [12, ['absent', 'excused']],
        [9, ['absent', 'late']], [7, ['late', 'late']],
      ]) {
        await db.attendance.createMany({ data: members.map(({ studentId }, i) => ({
          studentId, meetingId: meetings[day].id, status: statuses[39 - i] ?? 'present',
        })) });
      }
      await db.leave.createMany({ data: members.slice(5, 13).map(({ studentId }) => ({
        studentId, meetingId: meetings[15].id, reason: 'Lịch khám', status: 'rejected', submittedAt: new Date(),
      })) });
      const api = 'http://127.0.0.1:3049/v1/';
      for (const [index, day, reason, name] of [
        [1, 16, 'Gia đình có việc riêng, em xin nghỉ một buổi.', 'Don_xin_phep_gia_dinh.png'],
        [0, 15, 'Em có lịch tái khám vào buổi sáng.', 'Lich hen kham.png'],
        [39, 14, 'Em bị sốt, xin phép nghỉ để đi khám.', 'Giay kham benh.png'],
      ]) {
        const post = async (path, body, token) => {
          const response = await fetch(api + path, {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
            body: JSON.stringify(body),
          });
          assert.equal(response.status, 201, path);
          return (await response.json()).data;
        };
        const auth = await post('auth/login', { email: members[index].student.email, password: process.env.SEED_PASSWORD });
        const token = auth.tokens.accessToken;
        const path = 'sessions/' + meetings[day].id + '/leave';
        const draft = await post(path, { reason, draft: true }, token);
        const file = await post('files', { kind: 'leave', resourceId: draft.id, requestId: require('node:crypto').randomUUID() }, token);
        const form = new FormData();
        form.append('file', new Blob([require('node:fs').readFileSync('assets/images/favicon.png')], { type: 'image/png' }), name);
        assert.equal((await fetch(api + 'files/' + file.id + '/bytes', {
          method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form,
        })).status, 201);
        await post(path, { reason, draftId: draft.id }, token);
      }
      await page.clock.setFixedTime(new Date('2026-10-14T08:00:00+07:00'));
      await login(creator);
      const url = base + '/class/attendance/' + cls.id + '?meetingId=' + meetings[14].id;
      await page.goto(url);
      const summary = 'Có mặt 36 · Vắng 2 · Trễ 1 · Phép 1';
      await capture('F059', summary);
      await button('Lưu điểm danh →');
      await exact('Đã cập nhật 40 sinh viên.').waitFor();
      await capture('F059-saved', 'Đã lưu điểm danh');
      await button('Nguyễn Minh Anh · Có mặt');
      await capture('F059-unsaved', 'Chưa lưu thay đổi');
      await button('Nguyễn Minh Anh · Trễ');
      await button('Lưu điểm danh →');
      await exact('Đã lưu điểm danh').waitFor();
      await page.reload();
      await exact('Có mặt 35 · Vắng 2 · Trễ 2 · Phép 1').waitFor();
      await button('Nguyễn Minh Anh · Có mặt');
      await button('Lưu điểm danh →');
      await exact('Đã lưu điểm danh').waitFor();
      await button('Tùy chọn điểm danh');
      await button('Tài liệu buổi học');
      await page.getByRole('button', { name: 'Đính kèm tệp' }).last().waitFor();
      await page.reload();
      await button('Tùy chọn điểm danh');
      await button('Lịch sử điểm danh');
      await capture('F060', '93,75%');
      await exact('150/160 lượt').waitFor();
      await exact('Tháng 9').click();
      await exact('Chưa điểm danh trong tháng này.').waitFor();
      await exact('Tháng 10').click();
      await exact('12/10 · Thứ Hai').click();
      await exact('12/10/2026').waitFor();
      assert.equal(new URL(page.url()).searchParams.get('meetingId'), meetings[12].id);
      await button('Nguyễn Minh Anh · Vắng');
      await button('Quay lại');
      await exact('Tiếp tục chỉnh sửa').click();
      await exact('Chưa lưu thay đổi').waitFor();
      await button('Quay lại');
      await exact('Bỏ thay đổi').click();
      await exact('93,75%').waitFor();
      await page.goto(url);
      await button('Tùy chọn điểm danh');
      await button('Duyệt đơn xin nghỉ');
      await exact('Đã xử lý (8)').waitFor();
      await capture('F061', '3 đơn xin nghỉ chờ duyệt');
      await exact('Giay kham benh.png').click();
      await page.locator('img[src^="blob:"]').last().waitFor();
      await page.reload();
      const decide = async (label, count) => {
        await page.getByRole('button', { name: label, exact: true }).first().click();
        await exact('Chờ duyệt (' + count + ')').waitFor();
        await exact('Đã xử lý (' + (11-count) + ')').waitFor();
      };
      await decide('Duyệt', 2);
      await exact('Đã duyệt đơn xin nghỉ của ' + members[39].student.fullName + '.').waitFor({ state: 'hidden' });
      await capture('F061-approved', '2 đơn xin nghỉ chờ duyệt');
      await decide('Từ chối', 1);
      await decide('Duyệt', 0);
      await page.reload();
      await exact('Đã xử lý (11)').waitFor();
      await capture('F061-empty', 'Không có đơn nào cần duyệt');
      await exact('Đã xử lý (11)').click();
      await exact('Lý do: Em có lịch tái khám vào buổi sáng.').waitFor();
      await page.goto(url);
      await exact('Có mặt 36 · Vắng 1 · Trễ 1 · Phép 2').waitFor();
      const protectedMark = page.getByRole('button', { name: members[39].student.fullName + ' · Có mặt' });
      assert(await protectedMark.isDisabled());
      await exact('Tất cả có mặt').click();
      await exact('Có mặt 39 · Vắng 0 · Trễ 0 · Phép 1').waitFor();
      await page.clock.setFixedTime(new Date());
    }
    if (process.argv.includes('--teaching')) {
      await teaching();
      assert.deepEqual(errors, []);
      return;
    }
    async function enrolledStudents(db, classId, count) {
      const roster = await lecturerFixtures(db, true);
      const members = await db.enrollment.findMany({
        where: { classId: roster.classId, status: 'active' }, select: { studentId: true },
        orderBy: { student: { studentCode: 'asc' } }, take: count,
      });
      assert.equal(members.length, count);
      await db.enrollment.createMany({
        data: members.map(({ studentId }) => ({ classId, studentId, status: 'active' })), skipDuplicates: true,
      });
      return members.map(m => m.studentId);
    }

    async function board() {
      const db = app.get(Db);
      const { creator } = await lecturerFixtures(db);
      const title = 'Lịch kiểm tra giữa kỳ';
      const courseCode = 'MAT101.01';
      const description = 'Học phần Toán cao cấp. Bài giảng, bài tập và thông báo dành cho lớp MAT101.01.';
      const course = await db.class.create({ data: {
        name: 'MAT101.01 – Toán cao cấp', subject: 'Toán cao cấp', semester: '2026–2027',
        code: require('node:crypto').randomBytes(5).toString('hex').toUpperCase(),
        room: 'A201', lecturerId: creator.id,
        announcements: { create: [
          { title, content: 'Thứ Sáu 16/10, lớp kiểm tra chương Hàm số. Các em ôn bài 1–5 và mang máy tính nhé!',
            pinned: true, publishAt: new Date(), notified: true },
          { title: 'Học liệu tuần mới', content: 'Xem bài giảng trong lớp.',
            publishAt: new Date(Date.now() - 86400000), notified: true },
        ] },
      } });
      await page.context().clearCookies();
      await login(creator);
      await exact('Vào lớp →').click();
      await exact('Đã xem 0/0 · 0 bình luận').waitFor();
      const people = await enrolledStudents(db, course.id, 40);
      const post = await db.announcement.findFirstOrThrow({ where: { classId: course.id, title } });
      const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      await db.announcement.update({ where: { id: post.id }, data: {
        publishAt: new Date(today + 'T07:00:00+07:00'),
        reads: { create: people.slice(0, 38).map(studentId => ({ studentId })) },
        comments: { create: people.slice(0, 6).map(authorId => ({ authorId, content: 'Em đã đọc.' })) },
      } });
      await page.reload();
      await exact('Đã xem 38/40 · 6 bình luận').waitFor();
      await capture('F055', title);
      await exact(title).click();
      await page.getByPlaceholder('Viết bình luận', { exact: true }).fill('Ôn bài 1 đến 5');
      await button('Gửi bình luận');
      await exact('Ôn bài 1 đến 5').waitFor();
      await page.reload();
      await exact('Đã xem 38/40 · 7 bình luận').waitFor();
      const settings = async () => {
        await page.getByLabel('Tùy chọn lớp', { exact: true }).click();
        await exact(course.code).waitFor();
        await exact('Cài đặt lớp học').click();
        await exact('Mô tả lớp').waitFor();
      };
      await settings();
      const input = (name) => page.getByLabel(name, { exact: true }).and(page.locator(':not([inert] *)')).last();
      await input('Tên lớp').fill('Toán cao cấp');
      await input('Mô tả lớp').fill(description);
      await input('Mã học phần').fill(courseCode);
      await exact('Lưu thay đổi').click();
      await exact(title).waitFor();
      await exact(course.name).waitFor();
      await settings();
      assert.equal(await input('Mô tả lớp').inputValue(), description);
      assert.equal(await input('Mã học phần').inputValue(), courseCode);
      await exact('Đã lưu thay đổi cài đặt lớp học.').waitFor({ state: 'hidden' });
      await capture('F055-settings', 'Thành viên');
      await exact('Lưu trữ lớp học').click();
      await exact('Lưu trữ lớp học?').waitFor();
      await page.evaluate(() => Promise.all(document.getAnimations().filter(a =>
        a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
      await capture('F055-archive', 'Lưu trữ lớp học?');
      await exact('Hủy').click();
      const saved = () => db.class.findUniqueOrThrow({ where: { id: course.id } });
      assert.equal((await saved()).archived, false);
      await exact('Lưu trữ lớp học').click();
      await exact('Lưu trữ lớp').click();
      await exact('Lớp đã lưu trữ').waitFor();
      assert.equal((await saved()).archived, true);
      assert.equal((await saved()).code, course.code);
      await exact('Xem lớp').click();
      await exact(title).waitFor();
      assert.equal(await exact('Đăng bài').count(), 0);
      await exact(title).click();
      await exact('Ôn bài 1 đến 5').waitFor();
      assert.equal(await exact('Gửi bình luận').count(), 0);
    }
    if (process.argv.includes('--board')) {
      await board();
      assert.deepEqual(errors, []);
      return;
    }
    async function lecturer() {
      const db = app.get(Db);
      const { teacher, creator, empty, names } = await lecturerFixtures(db);
      for (const [i, count, pending] of [[0, 40, 5], [1, 38, 7]]) {
        const cls = await db.class.findUniqueOrThrow({ where: { code: 'VISLEC' + i } });
        assert.equal(cls.lecturerId, teacher.id);
        const classId = cls.id;
        const ids = await enrolledStudents(db, classId, count);
        if (!await db.assignment.count({ where: { classId } })) {
          await db.assignment.create({ data: {
            classId, title: 'Bài tập tuần 1', kind: 'essay', published: true,
            opensAt: new Date('2026-10-01'), dueAt: new Date('2026-10-13'), duration: 25, attemptsAllowed: 1,
            late: false, resubmit: false, released: false, showKeys: false, instructions: 'Bài tập', questions: [],
            submissions: { create: ids.slice(0, pending).map(studentId => ({
              studentId, requestId: 'week-1', late: false, content: 'Bài làm', createdAt: new Date('2026-10-12'),
            })) },
          } });
        }
        if (!i && !await db.leave.count({ where: { meeting: { classId } } })) {
          const m = await db.meeting.findFirstOrThrow({ where: { classId }, orderBy: { startsAt: 'desc' } });
          await db.leave.createMany({ data: ids.slice(0, 3).map(studentId => ({
            studentId, meetingId: m.id, reason: 'Lịch khám', status: 'pending', submittedAt: new Date(),
          })) });
        }
      }
      await page.context().clearCookies();
      await login(empty);
      await capture('F051-empty', 'Tạo lớp đầu tiên');
      await exact('Lớp học').click();
      await capture('F052-empty', 'Bạn chưa có lớp học nào');
      await exact('+ Tạo lớp').click();
      await exact('Tạo lớp học').waitFor();
      await page.context().clearCookies();
      await login(teacher);
      await exact('Lịch dạy hôm nay').waitFor();
      await duringLoad('**/v1/home', () => page.reload(), 'F051-loading', 'Đang tải trang chủ...');
      await exact('12 →').waitFor();
      await exact('3 →').waitFor();
      await capture('F051', 'Toán cao cấp · MAT101.01');
      await exact('Tất cả →').click();
      await exact(names[1]).waitFor();
      await exact('38 sinh viên · 7 bài chờ chấm').waitFor();
      await capture('F052', '40 sinh viên · 5 bài chờ chấm');
      const search = page.getByPlaceholder('Tìm lớp hoặc học phần');
      await search.fill('PHY101');
      await exact(names[0]).waitFor({ state: 'hidden' });
      await exact(names[1]).waitFor();
      await search.fill('');
      await exact(names[0]).waitFor();
      await exact('Học phần ⌄').click();
      await exact('Toán cao cấp').click();
      await exact(names[0]).waitFor();
      await exact(names[1]).waitFor({ state: 'hidden' });
      await exact('Tất cả').click();
      await exact(names[1]).waitFor();
      await page.getByLabel('Bộ lọc lớp', { exact: true }).click();
      await exact('Lớp đã lưu trữ').click();
      await capture('F052-archived', 'Xem lớp');
      await exact('Đang dạy').click();
      await exact('+ Tạo lớp mới').waitFor();

      await page.context().clearCookies();
      await login(creator);
      await exact('Tạo lớp đầu tiên').click();
      await page.getByPlaceholder('A201').fill('A201');
      await button('Tạo lớp');
      await capture('F053-error', 'Vui lòng nhập tên lớp.');
      await page.getByLabel('Tên lớp', { exact: true }).fill(names[0]);
      await button('Chọn học phần');
      await page.getByLabel('Nhập tên học phần', { exact: true }).fill('Toán cao cấp');
      await button('Dùng học phần này');
      await exact('+ Thêm buổi học').click();
      await exact('+ Thêm buổi học').click();
      await exact('Thứ Ba').click();
      await exact('Thứ Hai · Thứ Tư').waitFor();
      await page.mouse.move(181, 300);
      await page.mouse.wheel(0, -1000);
      await page.waitForFunction(() => [...document.querySelectorAll('div')].every(el => !el.scrollTop));
      await capture('F053', 'Thứ Hai · Thứ Tư');
      const choose = page.waitForEvent('filechooser');
      await page.getByLabel('Chọn ảnh bìa', { exact: true }).click();
      // The original Figma resource is JPEG encoded despite its repository extension.
      await (await choose).setFiles({
        name: 'cover.jpg', mimeType: 'image/jpeg',
        buffer: require('node:fs').readFileSync(resolve('assets/figma/lecturer-class-cover.png')),
      });
      await exact('Bỏ ảnh bìa').waitFor();
      await page.route('**/v1/files/*/bytes', r => r.abort(), { times: 1 });
      await button('Tạo lớp');
      await exact('Thử tải lại ảnh bìa').click();
      await exact('Tạo lớp thành công').waitFor();
      const rows = await db.class.findMany({ where: { lecturerId: creator.id } });
      assert.equal(rows.length, 1);
      assert.equal(rows[0].name, names[0]);
      assert.match(rows[0].scheduleText, /Thứ Hai.*Thứ Tư/);
      assert.equal(await db.attachment.count({
        where: { resourceId: rows[0].id, kind: 'cover', status: 'ready' },
      }), 1);
      await page.setViewportSize({ width: 390, height: 865 });
      const picture = page.getByAltText('Ảnh bìa lớp', { exact: true });
      await picture.waitFor();
      assert.equal(await picture.evaluate(async img => {
        await img.decode();
        return img.naturalWidth > 0 && img.src.startsWith('data:image/jpeg');
      }), true);
      await capture('F054', rows[0].code);
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await exact('Sao chép').click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), rows[0].code);
      await exact('Vào lớp →').click();
      await page.waitForURL(url => url.pathname.endsWith('/' + rows[0].id));
      await page.setViewportSize({ width: 390, height: 844 });
    }
    async function preview(){
      const db=app.get(Db);
      const {teacher,course,lessons}=await lessonManagementFixtures(db);
      const draft=lessons[2];
      const where={lessonId:draft.id,studentId:teacher.id};
      const note='Xem lại phần định nghĩa';
      await db.note.deleteMany({where:{...where,content:note}});
      await page.context().clearCookies();
      await login(teacher);
      if(!await db.attachment.count({where:{kind:'lesson',resourceId:draft.id,status:'ready',mime:'video/mp4'}})){
        await page.goto(base+'/lessons/create?id='+draft.id);
        await button('Tải lên nội dung');
        const chooser=page.waitForEvent('filechooser');
        await button('Từ thiết bị');
        await (await chooser).setFiles('test/portrait-lesson.mp4');
        await exact('Tải lên hoàn tất').waitFor();
      }
      const progress=[];
      const observe=r=>{if(r.url().endsWith('/progress'))progress.push(r.url())};
      page.on('request',observe);
      await page.goto(base+'/lessons/manage?classId='+course.id);
      await exact('03. '+draft.title).click();
      await exact('Bài giảng (2)').waitFor();
      await exact('12 phút · Bản xem trước').waitFor();
      await button('Xem trước '+draft.title);
      await button('Tạm dừng video');
      await page.getByLabel('Tua video').click({position:{x:73,y:16}});
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('video')).some(v=>v.currentTime>133&&v.currentTime<136));
      await page.getByText(/^02:1[34] \/ 12:00$/).waitFor();
      await capture('F067','Đang xem trước');
      await button('Tốc độ phát');
      await exact('1.25×').waitFor();
      await exact('Ghi chú (0)').click();
      await page.getByLabel('Ghi chú xem trước',{exact:true}).fill(note);
      await button('Thêm ghi chú');
      await exact('Ghi chú (1)').waitFor();
      await page.reload();
      await exact('Ghi chú (1)').click();
      await exact(note).waitFor();
      await button('Xóa ghi chú');
      await exact('Ghi chú (0)').waitFor();
      await button('Tài liệu bài giảng');
      await exact('Đính kèm tệp').waitFor();
      await button('Đóng tài liệu');
      await exact('Đính kèm tệp').waitFor({state:'hidden'});
      await button('Hoàn thành & học tiếp →');
      await page.waitForURL(u=>u.pathname==='/lessons/manage'&&u.searchParams.get('classId')===course.id);
      page.off('request',observe);
      assert.deepEqual(progress,[]);
      assert.equal(await db.progress.count({where}),0);
      assert.equal(await db.note.count({where}),0);
      console.log('PASS F067 playback, speed, private notes after reload, attachments, return without progress');
      await page.context().clearCookies();
    }
    if(process.argv.includes('--preview')){
      await preview();
      assert.deepEqual(errors,[]);
      return;
    }
    async function publication(){
      const db=app.get(Db);
      const {teacher,course,courses,lessons}=await lessonManagementFixtures(db);
      const draft=lessons[2],recipient=courses[2];
      await db.lesson.update({where:{id:draft.id},data:{assignmentId:null,notifyStudents:true}});
      await page.context().clearCookies();
      await login(teacher);
      await page.goto(base+'/lessons/create?id='+draft.id);
      await exact('Tạo bài giảng').waitFor();
      if(!await db.attachment.count({where:{kind:'lesson',resourceId:draft.id,status:'ready',mime:'video/mp4'}})){
        await button('Tải lên nội dung');
        const chooser=page.waitForEvent('filechooser');
        await button('Từ thiết bị');
        await (await chooser).setFiles('test/portrait-lesson.mp4');
        await exact('Tải lên hoàn tất').waitFor();
        await button('Dùng video này');
      }else{
        await button('Tiếp tục đăng');
      }
      await exact('Đăng & hẹn giờ').waitFor();
      const group=name=>page.getByRole('checkbox',{name,exact:true});
      await group(recipient.name).click();
      const notify=page.getByRole('switch',{name:'Gửi thông báo cho sinh viên'});
      await notify.click();
      await exact('Không gửi thông báo cho sinh viên.').waitFor();
      await notify.click();
      await exact('Thông báo tới 118 sinh viên khi bài được đăng.').waitFor();
      await page.getByRole('radio',{name:'Hẹn giờ'}).click();
      const day=page.getByLabel('Ngày đăng');
      await day.fill('31/02/2099');
      await button('Hẹn giờ đăng cho 2 nhóm');
      await exact('Chọn ngày và giờ trong tương lai (giờ Việt Nam).').waitFor();
      await page.getByRole('radio',{name:'Đăng ngay'}).click();
      await page.getByRole('radio',{name:'Hẹn giờ'}).click();
      await day.fill('15/10/2099');
      await capture('F066','Chọn nhóm đăng · Đã chọn 2 nhóm');
      const response=page.waitForResponse(r=>r.url().endsWith('/lessons/'+draft.id+'/publish'));
      await button('Hẹn giờ đăng cho 2 nhóm');
      const result=await response;
      assert.equal(result.status(),201);
      const {data}=await result.json();
      assert.equal(data.targets.length,2);
      assert.equal(data.targets[0].classId,course.id);
      assert.equal(data.targets[1].classId,recipient.id);
      assert.equal(data.publishAt,'2099-10-15T00:00:00.000Z');
      await capture('F066-success','Đã hẹn giờ đăng bài giảng');
      const copy=data.targets[1].lessonId;
      const where={id:{in:[draft.id,copy]},notified:false,notifyStudents:true,publishAt:new Date(data.publishAt)};
      assert.equal(await db.lesson.count({where}),2);
      assert.ok(await db.attachment.count({where:{resourceId:copy,kind:'lesson',status:'ready',mime:'video/mp4'}}));
      await button('Về quản lý bài giảng');
      await page.waitForURL(u=>u.pathname==='/lessons/manage');
      await exact('07:00 · 15/10/2099 · Chưa đăng').waitFor();
      // Only remove the test references created by this run. Bytes remain owned by the source.
      await db.attachment.deleteMany({where:{resourceId:copy,ownerId:teacher.id,kind:'lesson'}});
      await db.lesson.delete({where:{id:copy}});
      await button('Thao tác '+draft.title);
      await exact('Chỉnh sửa bài giảng').click();
      await button('Tùy chọn bài giảng');
      await button('Chuyển về bản nháp');
      await exact('Nháp').waitFor();
      assert.equal((await db.lesson.findUniqueOrThrow({where:{id:draft.id}})).publishAt,null);
      await page.context().clearCookies();
    }
    if(process.argv.includes('--publish')){
      await publication();
      assert.deepEqual(errors,[]);
      return;
    }
    async function lessonUpload(){
      const db=app.get(Db);
      const {teacher,course,lessons}=await lessonManagementFixtures(db);
      const draft=lessons[2],filename='Dinh_nghia_dao_ham.mp4';
      await page.context().clearCookies();
      await login(teacher);
      await page.goto(base+'/lessons/create?id='+draft.id);
      await exact('Tạo bài giảng').waitFor();
      await button('Tải lên nội dung');
      await exact('Thêm nội dung bài giảng').waitFor();
      await button('Google Drive');
      await exact('Chọn tệp').waitFor();
      const drive=page.waitForEvent('filechooser');
      await button('Chọn tệp');
      await (await drive).setFiles([]);
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      const throttle=uploadThroughput=>cdp.send('Network.emulateNetworkConditions',{
        offline:false,latency:0,downloadThroughput:-1,uploadThroughput
      });
      const pick=async(label,data)=>{
        const chooser=page.waitForEvent('filechooser');
        await button(label);
        await (await chooser).setFiles(data);
      };
      const clip=require('node:fs').readFileSync('test/portrait-lesson.mp4');
      let data;
      if(process.argv.includes('--captions')){
        data = await db.attachment.findFirstOrThrow({where:{resourceId:draft.id,status:'ready',mime:'video/mp4'},orderBy:{createdAt:'desc'}});
        await cdp.detach();
      }else{
      await throttle(60000);
      try{
        await pick('Từ thiết bị',{name:filename,mimeType:'video/mp4',buffer:clip});
        const percent=page.getByText(/^Đang tải · (6[4-9]|7[0-9])%$/);
        await percent.waitFor();
        await capture('F065');
        console.log('Observed XHR',await page.getByText(/^Đang tải · /).innerText());
        await button('Hủy tải lên');
        await exact('Đã hủy tải lên.').waitFor();
      }finally{
        await throttle(-1);
        await cdp.detach();
      }
      await page.route('**/v1/files/*/lesson-content',r=>r.abort('internetdisconnected'),{times:1});
      await button('Thử tải lại');
      await page.getByText(/^Mất kết nối mạng/).waitFor();
      await capture('F065-error','Tải lên thất bại');
      const response=page.waitForResponse(r=>r.url().endsWith('/lesson-content')&&r.request().method()==='POST');
      await button('Thử tải lại');
      assert.equal((await response).status(),201);
      data=(await (await response).json()).data;
      }
      await exact('Tải lên hoàn tất').waitFor();
      const caption='Đạo hàm của hàm số';
      const captionResponse=page.waitForResponse(r=>r.url().endsWith('/captions') && r.request().method()==='PATCH');
      await pick('Thêm phụ đề',{name:'Dao_ham.vi.srt',mimeType:'application/x-subrip',
        buffer:Buffer.from('1\n00:00:00,000 --> 00:12:00,000\n'+caption)});
      assert.equal((await captionResponse).status(),200);
      await capture('F065-ready','Dao_ham.vi.srt');
      const stored=await db.attachment.findUniqueOrThrow({where:{id:data.id}});
      assert.equal(stored.durationSeconds,720);
      assert.equal(stored.captions[0].text,caption);
      assert.equal(stored.resourceId,draft.id);
      assert.equal(stored.ownerId,teacher.id);
      await button('Dùng video này');
      await page.waitForURL(u=>u.pathname==='/lessons/publish');
      await page.context().clearCookies();
      const student=await db.user.findUniqueOrThrow({where:{email:'phase14-author-s0@test.invalid'}});
      assert.ok(await db.enrollment.count({where:{classId:course.id,studentId:student.id,status:'active'}}));
      await db.lesson.update({where:{id:draft.id},data:{publishAt:new Date(),notified:true}});
      try{
        await login(student);
        await page.goto(base+'/lessons/video/'+draft.id);
        await exact(caption).waitFor();
        await button('Toàn màn hình');
        await page.setViewportSize({width:844,height:390});
        await exact(caption).waitFor();
        await button('Phụ đề: Bật');
        await exact(caption).waitFor({state:'hidden'});
        await button('Phụ đề: Tắt');
        await exact(caption).waitFor();
      }finally{
        await db.lesson.update({where:{id:draft.id},data:{publishAt:null,notified:false}});
        await page.setViewportSize({width:390,height:844});
        await page.context().clearCookies();
      }
    }
    if(process.argv.includes('--upload')||process.argv.includes('--captions')){
      await lessonUpload();
      assert.deepEqual(errors,[]);
      return;
    }
    async function editor() {
      const db=app.get(Db);
      const {teacher,course,courses,lessons}=await lessonManagementFixtures(db);
      const draft=lessons[2],classId=course.id;
      const title='Bài tập đạo hàm cơ bản';
      const linked=await db.assignment.findFirst({where:{classId,title}}) ??
        await db.assignment.create({data:{
          classId,title,instructions:'Tính đạo hàm của hàm số.',kind:'quiz',published:true,
          opensAt:new Date('2026-01-01'),dueAt:new Date('2099-10-15'),duration:25,attemptsAllowed:1,
          late:false,resubmit:false,released:false,showKeys:false,questions:questions.slice(0,10)
        }});
      await db.lesson.update({where:{id:draft.id},data:{assignmentId:linked.id,updatedAt:new Date('2026-10-14T09:40:00+07:00')}});
      await page.context().clearCookies();
      await login(teacher);
      const filename='Dinh_nghia_dao_ham.mp4';
      if(!await db.attachment.findFirst({where:{resourceId:draft.id,kind:'lesson',status:'ready',mime:'video/mp4'}})){
        await page.goto(base+'/lessons/preview?id='+draft.id);
        await button('Tài liệu bài giảng');
        const choose=page.waitForEvent('filechooser');
        await button('Đính kèm tệp');
        const response=page.waitForResponse(r=>r.url().endsWith('/bytes')&&r.request().method()==='POST');
        await (await choose).setFiles({name:filename,mimeType:'video/mp4',buffer:require('node:fs').readFileSync('test/portrait-lesson.mp4')});
        assert.equal((await response).status(),201);
      }
      await page.goto(base+'/lessons/manage?classId='+classId);
      await button('Thao tác '+draft.title);
      await exact('Chỉnh sửa bài giảng').click();
      await exact(filename).waitFor();
      await exact(title).waitFor();
      await exact('10 câu · Đã gắn bài tập').waitFor();
      await capture('F064','Đã lưu lúc 09:40 · Chỉ giảng viên nhìn thấy');
      const field=page.getByLabel('Tiêu đề bài giảng',{exact:true});
      const path='**/v1/lessons/'+draft.id;
      const saved=()=>page.waitForResponse(r=>r.url().endsWith('/lessons/'+draft.id)&&r.request().method()==='PATCH');
      let release;
      const delayed=new Promise(resolve=>{release=resolve;});
      await page.route(path,async route=>{await delayed;await route.continue();},{times:1});
      const first=saved();
      try{
        await field.fill(draft.title+' 1');
        await capture('F064-saving','Đang lưu thay đổi, vui lòng chờ...');
        assert.ok(await page.getByRole('button',{name:'Tiếp tục đăng'}).isDisabled());
        await field.fill(draft.title+' 2');
      }finally{release();}
      assert.equal((await first).status(),200);
      assert.equal((await saved()).status(),200);
      const read=()=>db.lesson.findUniqueOrThrow({where:{id:draft.id}});
      assert.equal((await read()).title,draft.title+' 2');
      await page.getByText(/^Đã lưu lúc/).waitFor();
      await page.route(path,route=>route.abort('failed'),{times:1});
      await field.fill(draft.title);
      await page.getByRole('button',{name:'Thử lại',exact:true}).waitFor();
      assert.equal((await read()).title,draft.title+' 2');
      const retry=saved();
      await button('Thử lại');
      assert.equal((await retry).status(),200);
      assert.equal((await read()).publishAt,null);
      assert.equal((await read()).title,draft.title);
      await button('Chọn bài tập đi kèm');
      await exact('Gỡ bài tập').click();
      await button('Chọn bài tập đi kèm');
      await button(title);
      await button('Xem trước');
      await page.waitForURL(u=>u.pathname==='/lessons/preview');
      await page.goBack();
      await button('Lưu nháp');
      await page.waitForURL(u=>u.pathname==='/lessons/manage');
      assert.equal((await read()).assignmentId,linked.id);
      await page.goto(base+'/lessons/manage?classId='+courses[1].id);
      await button('+ Tạo bài giảng');
      const newTitle='Bài đọc '+require('node:crypto').randomUUID();
      const chapterName='Chương thử nghiệm';
      const chapterInput=page.getByLabel('Chương',{exact:true});
      await chapterInput.fill(chapterName);
      await field.fill(newTitle);
      await button('Bài đọc');
      const create=page.waitForResponse(r=>r.url().endsWith('/classes/'+courses[1].id+'/lessons')&&r.request().method()==='POST');
      await page.getByLabel('Mô tả bài giảng',{exact:true}).fill('Nội dung bài đọc.');
      assert.equal((await create).status(),201);
      await page.getByText(/^Đã lưu lúc/).waitFor();
      await button('Lưu nháp');
      await exact('01. '+newTitle).waitFor();
      assert.equal(await db.lesson.count({where:{title:newTitle,chapter:{classId:courses[1].id},publishAt:null}}),1);
      await button('Thao tác '+newTitle);
      await exact('Chỉnh sửa bài giảng').click();
      await button('Tiếp tục đăng');
      await page.waitForURL(u=>u.pathname==='/lessons/publish');
      await button('Đăng cho 1 nhóm');
      await exact('Đã đăng bài giảng').waitFor();
      await button('Về quản lý bài giảng');
      await page.waitForURL(u=>u.pathname==='/lessons/manage');
      await exact('Đã đăng').waitFor();
      const [created]=await db.lesson.findMany({where:{title:newTitle,chapter:{classId:courses[1].id}}});
      assert.ok(created.publishAt);
      await db.lesson.delete({where:{id:created.id}});
      await db.chapter.delete({where:{id:created.chapterId}});
      await page.context().clearCookies();
    }
    if(process.argv.includes('--editor')){
      await editor();
      assert.deepEqual(errors,[]);
      return;
    }
    async function management() {
      const db=app.get(Db);
      const {teacher,course,courses,chapters,lessons}=await lessonManagementFixtures(db);
      await page.context().clearCookies();
      await login(teacher);
      await page.goto(base+'/lessons/manage?classId='+course.id);
      await exact('Đã xem 45/60 sinh viên').waitFor();
      await capture('F063','07:00 · 20/10/2099 · Chưa đăng');
      await exact(chapters[0].title).click();
      await exact('01. '+lessons[0].title).waitFor({state:'hidden'});
      await exact(chapters[0].title).click();
      await exact('01. '+lessons[0].title).waitFor();
      async function drag(label,dy){
        const rect=await page.getByLabel(label,{exact:true}).first().boundingBox();
        assert.ok(rect);
        await page.mouse.move(rect.x+8,rect.y+12);
        await page.mouse.down();
        await page.mouse.move(rect.x+8,rect.y+12+dy,{steps:8});
        await page.mouse.up();
      }
      await drag('Sắp xếp bài 1',92);
      await exact('01. '+lessons[1].title).waitFor();
      await page.reload();
      await exact('01. '+lessons[1].title).waitFor();
      await button('Thao tác '+lessons[1].title);
      await exact('Đẩy xuống dưới').click();
      await exact('01. '+lessons[0].title).waitFor();
      await drag('Sắp xếp chương 2',-225);
      await exact('01. '+lessons[2].title).waitFor();
      await drag('Sắp xếp chương 1',135);
      await exact('01. '+lessons[0].title).waitFor();
      await button('Chọn học phần');
      await exact(courses[1].name).click();
      await capture('F063-empty','Bài giảng đầu tiên của học phần');
      await button('Tùy chọn bài giảng');
      await exact('Thêm chương mới').click();
      const chapterName='Chương mới thử nghiệm';
      await page.getByLabel('Tên chương',{exact:true}).fill(chapterName);
      await button('Thêm chương');
      await exact(chapterName).waitFor();
      const created=await db.chapter.findUniqueOrThrow({where:{classId_title:{classId:courses[1].id,title:chapterName}}});
      await db.chapter.delete({where:{id:created.id}});
      await page.context().clearCookies();
    }
    if(process.argv.includes('--management')){
      await management();
      assert.deepEqual(errors,[]);
      return;
    }
    async function classModule() {
      await lecturer();
      await board();
      await roster();
      await invitations();
      await teaching();
      await announcements();
    }
    if (process.argv.includes('--classes')) {
      await page.clock.setFixedTime(new Date());
      await classModule();
      assert.deepEqual(errors, []);
      return;
    }
    if (process.argv.includes('--lecturer')) {
      await lecturer();
      assert.deepEqual(errors, []);
      return;
    }
    async function grades() {
      await page.context().clearCookies();
      await login(await gradeFixtures(app.get(Db)));
      await page.goto(base + '/grades');
      await capture('F045', '8,2');
      await button('Chọn học kỳ');
      await button('Học kỳ II · 2026–2027');
      await capture('F045-empty', 'Học kỳ này chưa có điểm');
      await button('Chọn học kỳ');
      await button('Học kỳ I · 2026–2027');
      await exact(name).click();
      await capture('F046', 'Điểm theo thời gian');
      await exact('Bài đã chấm · 3').waitFor();
      await exact('Bài tập · Thấu cảm').click();
      await exact('Đã chấm điểm').waitFor();
      await page.goto(base + '/grades/progress');
      await capture('F047', '18 bài đã nộp');
      await exact('15 bài đúng hạn').waitFor();
      await page.goto(base + '/grades/badges');
      await capture('F050', '3 / 6 huy hiệu');
      await exact('Khởi đầu').waitFor();
      await exact('Chưa đạt · 3').click();
      await exact('Chuỗi 7 ngày học').waitFor();
      await exact('Đã đạt · 3').click();
      await exact('Điểm số tỏa sáng').click();
      await capture('F050-new', 'Một cột mốc đáng nhớ!');
      await button('Xem bộ sưu tập huy hiệu');
      await exact('Nỗ lực được ghi nhận.').waitFor();
    }
    if (process.argv.includes('--grades')) {
      await grades();
      assert.deepEqual(errors, []);
      return;
    }
    async function attendance() {
      const db = app.get(Db);
      // Only the synthetic student and this dedicated meeting in nethoc_test.
      const meetingId =
        (
          await db.meeting.findFirst({
            where: { classId: fixture.course.id, title: 'Buổi học tháng 10' },
          })
        )?.id ?? require('node:crypto').randomUUID();
      const lessonTime = {
        classId: fixture.course.id,
        title: 'Buổi học tháng 10',
        startsAt: new Date('2026-10-19T18:00:00+07:00'),
        endsAt: new Date('2026-10-19T19:30:00+07:00'),
      };
      const existingMeeting = await db.meeting.findUnique({ where: { id: meetingId } });
      if (existingMeeting) assert.equal(existingMeeting.classId, fixture.course.id);
      await db.meeting.upsert({
        where: { id: meetingId },
        create: { id: meetingId, ...lessonTime },
        update: lessonTime,
      });
      const studentMeeting = { meetingId, studentId: fixture.student.id };
      assert.equal(fixture.student.email, 'phase14-student@test.invalid');
      // Restore only this QA case's starting state, leaving unrelated meetings untouched.
      await db.$transaction([
        db.leave.updateMany({
          where: { ...studentMeeting, status: { in: ['draft', 'pending', 'approved'] } },
          data: { status: 'cancelled' },
        }),
        db.attendance.deleteMany({ where: { ...studentMeeting, status: 'excused' } }),
      ]);
      const api = 'http://127.0.0.1:3049/v1/';
      const auth = await fetch(api + 'auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fixture.lecturer.email,
          password: process.env.SEED_PASSWORD,
        }),
      });
      assert.equal(auth.status, 201);
      const token = (await auth.json()).data.tokens.accessToken;
      const teacherPost = async (path, data) => {
        const response = await fetch(api + path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify(data),
        });
        assert.equal(response.status, 201, path);
        return (await response.json()).data;
      };
      const addProof = async () => {
        const proofChooser = page.waitForEvent('filechooser');
        await button('Thêm minh chứng');
        await (
          await proofChooser
        ).setFiles({
          name: 'Lich_hen_kham.jpg',
          mimeType: 'image/jpeg',
          buffer: await page
            .evaluate(() =>
              Array.from(
                Uint8Array.from(
                  atob(document.createElement('canvas').toDataURL('image/jpeg').split(',')[1]),
                  (c) => c.charCodeAt(0),
                ),
              ),
            )
            .then((bytes) => Buffer.from(bytes)),
        });
        await exact('Lich_hen_kham.jpg').waitFor();
      };
      const dates = [1, 2, 5, 6, 7, 8, 9, 12, 13, 14, 15, 16];
      for (const d of dates) {
        const day = '2026-10-' + String(d).padStart(2, '0');
        const id = 'a765ea14-5da2-41ce-a9b6-9c63000001' + String(d).padStart(2, '0');
        const info = {
          classId: fixture.course.id,
          title: 'Buổi học ' + day,
          startsAt: new Date(day + 'T18:00:00+07:00'),
          endsAt: new Date(day + 'T19:30:00+07:00'),
        };
        const existing = await db.meeting.findUnique({ where: { id } });
        if (existing) assert.equal(existing.classId, fixture.course.id);
        await db.meeting.upsert({ where: { id }, create: { id, ...info }, update: info });
        const key = { meetingId: id, studentId: fixture.student.id };
        const status =
          d === 9 ? 'excused' : d === 15 ? 'absent' : [6, 13].includes(d) ? 'late' : 'present';
        await db.attendance.upsert({
          where: { meetingId_studentId: key },
          create: { ...key, status },
          update: { status },
        });
      }
      const calendar = base + '/grades/attendance?month=2026-10&classId=' + fixture.course.id;
      // Match the prototype day on the client. Server time and decisions remain real.
      await page.clock.setFixedTime(new Date('2026-10-16T21:00:00+07:00'));
      await page.goto(calendar);
      await exact('12 buổi').waitFor();
      await exact('8 có mặt').waitFor();
      await capture('F048', 'Tháng 10, 2026');
      await page.clock.setFixedTime(new Date());
      if (process.argv.includes('--calendar')) return;
      await button('Tháng trước');
      await exact('Tháng 9, 2026').waitFor();
      await button('Tháng sau');
      await button('2026-10-19');
      const reason =
        'Em có lịch tái khám theo hẹn của bác sĩ. Em sẽ xem lại bài và hoàn thành bài tập sau buổi học.';
      const reasonField = page.getByLabel('Lý do xin nghỉ', { exact: true });
      await reasonField.fill(reason);
      await capture('F049-compose', '19/10/2026 · Thứ Hai');
      await addProof();
      await button('Gửi đơn xin nghỉ');
      await capture('F049-pending', 'Đang chờ giảng viên phê duyệt');
      await button('Thu hồi đơn');
      await capture('F049-cancel', 'Hủy đơn xin nghỉ?');
      await button('Giữ đơn');
      await button('Thu hồi đơn');
      await button('Hủy đơn');
      await exact('Đơn xin nghỉ của tôi').waitFor();
      assert.equal(await db.leave.count({ where: { ...studentMeeting, status: 'pending' } }), 0);
      await button('+ Gửi đơn xin nghỉ');
      await button('Ngày nghỉ');
      await button('19/10/2026');
      await reasonField.fill(reason);
      await addProof();
      await button('Gửi đơn xin nghỉ');
      await exact('Chờ duyệt').waitFor();
      const sentLeave = await db.leave.findFirstOrThrow({
        where: { ...studentMeeting, status: 'pending' },
      });
      await teacherPost('leave/' + sentLeave.id, {
        status: 'rejected',
        feedback: 'Ảnh lịch hẹn chưa rõ.',
      });
      await page.reload();
      await capture('F049-rejected', 'Tạo đơn mới');
      await button('Tạo đơn mới');
      await exact('Xin nghỉ có kế hoạch.').waitFor();
      assert.equal(await exact('Lich_hen_kham.jpg').count(), 0);
      await reasonField.fill(reason);
      await addProof();
      await button('Gửi đơn xin nghỉ');
      await exact('Chờ duyệt').waitFor();
      const approved = await db.leave.findFirstOrThrow({
        where: { ...studentMeeting, status: 'pending' },
      });
      await teacherPost('leave/' + approved.id, { status: 'approved' });
      await page.reload();
      await capture('F049-approved', 'Đã duyệt');
      await button('Về điểm danh của tôi');
      await exact('2 có phép').waitFor();
    }
    if (process.argv.includes('--attendance')) {
      await login(fixture.student);
      await attendance();
      assert.deepEqual(errors, []);
      return;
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
    const videoLesson = fixture.lessons[6];
    const reading = fixture.lessons[7];
    const pdfLesson = fixture.lessons[8];
    const fileReady = (resourceId) =>
      app.get(Db).attachment.findFirst({ where: { resourceId, kind: 'lesson', status: 'ready' } });
    const needsVideo = !(await app.get(Db).attachment.findFirst({
      where: {
        kind: 'lesson',
        resourceId: videoLesson.id,
        status: 'ready',
        mime: 'video/mp4',
        size: require('node:fs').statSync('test/portrait-lesson.mp4').size,
      },
    }));
    const needsImage = !(await fileReady(reading.id));
    const needsPdf = !(await app.get(Db).attachment.findFirst({
      where: {
        kind: 'lesson',
        resourceId: pdfLesson.id,
        status: 'ready',
        mime: 'application/pdf',
        size: { gt: 10000 },
      },
    }));
    if (
      needsImage ||
      needsVideo ||
      needsPdf ||
      !postFile ||
      new Set(materialIds.map((m) => m.resourceId)).size < fixture.sessions.length
    ) {
      await login(fixture.lecturer);
      const PDFDocument = backend('pdfkit');
      const pdf = new PDFDocument({ size: [350, 530], margin: 0 });
      for (const [id, weight] of [
        ['regular', '400Regular'],
        ['bold', '600SemiBold'],
      ])
        pdf.registerFont(
          id,
          resolve('node_modules/@expo-google-fonts/inter/' + weight + '/Inter_' + weight + '.ttf'),
        );
      const chunks = [];
      pdf.on('data', (data) => chunks.push(data));
      const done = new Promise((resolve) => pdf.on('end', resolve));
      for (let n = 1; n <= 12; n++) {
        if (n > 1) pdf.addPage();
        pdf.font('bold').fontSize(10).fillColor('#2563eb').text('NÉT HỌC · THIẾT KẾ UI/UX', 24, 22);
        pdf
          .fontSize(24)
          .fillColor('#0f172a')
          .text(n === 3 ? '5 bước tư duy thiết kế' : 'Tư duy thiết kế', 24, 56);
        pdf
          .font('regular')
          .fontSize(12)
          .fillColor('#64748b')
          .text('Bắt đầu từ con người, kết thúc bằng giá trị.', 24, 113);
        if (n === 3)
          [
            ['Thấu cảm', 'Quan sát và lắng nghe người dùng.'],
            ['Xác định', 'Chọn nhu cầu và viết vấn đề.'],
            ['Lên ý tưởng', 'Khám phá nhiều hướng giải quyết.'],
            ['Tạo mẫu', 'Biến ý tưởng thành mô hình thử.'],
            ['Kiểm thử', 'Học từ phản hồi và cải tiến.'],
          ].forEach(([label, body], i) => {
            const y = 156 + i * 62;
            pdf.circle(41, y + 17, 17).fill('#dbeafe');
            pdf
              .font('bold')
              .fontSize(12)
              .fillColor('#2563eb')
              .text('0' + (i + 1), 33, y + 9);
            pdf
              .fontSize(14)
              .fillColor('#0f172a')
              .text(label, 70, y - 2);
            pdf
              .font('regular')
              .fontSize(12)
              .fillColor('#64748b')
              .text(body, 70, y + 20);
          });
        pdf.moveTo(24, 470).lineTo(326, 470).stroke('#e2e8f0');
        pdf
          .font('regular')
          .fontSize(10)
          .fillColor('#64748b')
          .text('Lý Quỳnh Trần · Tư duy thiết kế', 24, 492);
        pdf.text(String(n).padStart(2, '0'), 278, 492);
      }
      pdf.end();
      await done;
      async function attach(index, kind = 'pdf') {
        const pick = page.waitForEvent('filechooser');
        await page.getByRole('button', { name: 'Đính kèm tệp', exact: true }).nth(index).click();
        const upload = page.waitForResponse(
          (r) => r.request().method() === 'POST' && r.url().endsWith('/bytes'),
        );
        await (
          await pick
        ).setFiles(
          kind === 'reading'
            ? {
                name: 'lesson-thumb.jpg',
                mimeType: 'image/jpeg',
                buffer: require('node:fs').readFileSync('assets/figma/lesson-thumb.png'),
              }
            : kind === 'video'
              ? 'test/portrait-lesson.mp4'
              : {
                  name: 'Tu_duy_thiet_ke.pdf',
                  mimeType: 'application/pdf',
                  buffer: Buffer.concat(chunks),
                },
        );
        assert.equal((await upload).status(), 201);
      }
      for (const [lesson, missing] of [
        [videoLesson, needsVideo],
        [pdfLesson, needsPdf],
        [reading, needsImage],
      ]) {
        if (!missing) continue;
        await page.goto(base + '/lessons/preview?id=' + lesson.id);
        await button('Tài liệu bài giảng');
        await attach(0, lesson.kind);
        assert.ok(await fileReady(lesson.id));
      }
      if (!postFile) {
        await page.goto(base + '/class/' + fixture.course.id);
        await exact(fixture.announcement.title).click();
        await attach(0);
        await page
          .getByText(/^application\/pdf · /)
          .first()
          .waitFor();
      }
      for (const meeting of fixture.sessions) {
        if (materialIds.some((m) => m.resourceId === meeting.id)) continue;
        await page.goto(base + '/class/attendance/' + fixture.course.id + '?meetingId=' + meeting.id);
        await button('Tùy chọn điểm danh');
        await button('Tài liệu buổi học');
        await attach(0);
        assert.ok(
          await app.get(Db).attachment.findFirst({
            where: { kind: 'meeting', status: 'ready', resourceId: meeting.id },
          }),
        );
      }
      await page.context().clearCookies();
    }
    async function verifyPdf() {
      const pdfUrl = base + '/lessons/pdf/' + pdfLesson.id;
      await page.route('**/v1/files/*/raw?*', (route) => route.abort('failed'), { times: 1 });
      await page.goto(pdfUrl);
      await capture('F027-error', 'Không thể tải tài liệu PDF');
      await button('Thử tải lại');
      await exact('Trang 1 / 12').waitFor();
      await button('Trang sau →');
      await button('Trang sau →');
      await page.waitForFunction(() => {
        const next = [...document.querySelectorAll('[role=button]')].find((el) =>
          el.textContent.includes('Trang sau'),
        );
        return next && next.getAttribute('aria-disabled') !== 'true';
      });
      await exact('Tu_duy_thiet_ke.pdf').waitFor();
      await page.locator('canvas[aria-label="Trang 3"]').evaluate((el) => {
        for (let p = el.parentElement; p; p = p.parentElement) p.scrollTop = 0;
      });
      await capture('F027', 'Trang 3 / 12');
      await button('Phóng to');
      await exact('125%').waitFor();
      await button('Thu nhỏ');
      await button('← Trang trước');
      await exact('Trang 2 / 12').waitFor();
    }
    async function lessonStates() {
      const db = app.get(Db);
      const peer = await db.user.findUniqueOrThrow({ where: { email: 'phase14-peer0@test.invalid' } });
      const label = 'Bài tập tư duy thiết kế';
      const task = await db.assignment.findFirst({ where: { classId: fixture.course.id, title: label } }) ??
        await db.assignment.create({ data: {
          classId: fixture.course.id, title: label, instructions: 'Phác thảo ý tưởng.', kind: 'essay',
          opensAt: new Date('2026-10-01'), dueAt: new Date('2099-10-15'), duration: 25, attemptsAllowed: 1,
          published: true, late: false, resubmit: false, released: false, showKeys: false, questions: [],
          targets: { create: { studentId: peer.id } },
        } });
      await db.lesson.update({ where: { id: videoLesson.id }, data: { assignmentId: task.id } });
      for (const lesson of fixture.lessons.slice(0, 7)) {
        const key = { studentId: peer.id, lessonId: lesson.id };
        const data = { completed: lesson.order <= 6, seconds: lesson.order === 7 ? 100 : 0,
          completedAt: lesson.order <= 6 ? new Date() : null };
        await db.progress.upsert({ where: { studentId_lessonId: key }, create: { ...key, ...data }, update: data });
      }
      await page.context().clearCookies();
      await login(peer);
      await page.goto(base + '/lessons/video/' + videoLesson.id);
      await exact('01:40 / 12:00').waitFor();
      await button('Ghi chú');
      await capture('F028-empty', 'Bạn chưa có ghi chú');
      await button('+ Ghi chú tại 01:40');
      await exact('Mốc video · 01:40').waitFor();
      await button('Hủy chỉnh sửa');
      await button('Quay lại video');
      await exact('01:40 / 12:00').waitFor();
      await button('Đánh dấu đã học');
      await page.getByText(/Bạn đã hoàn thành 7\/24 bài/).waitFor();
      await page.evaluate(() => Promise.all(document.getAnimations().filter(a =>
        a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
      await capture('F030', 'Bạn đã hoàn thành bài học!');
      await page.getByRole('button', { name: 'Bài tiếp theo →', exact: true }).waitFor();
      await button('Làm bài tập đi kèm');
      await page.waitForURL(url => url.pathname === '/assignments/essay/' + task.id);
      await exact(label).waitFor();
      await page.goBack();
      await button('Bài sau →');
      await exact('08. Xác định vấn đề').waitFor();
      assert.ok(await db.progress.count({ where: { studentId: peer.id, lessonId: videoLesson.id, completed: true } }));
      await page.context().clearCookies();
    }
    if (process.argv.includes('--lesson-states')) {
      await lessonStates();
      await login(fixture.student);
      await verifyPdf();
      assert.deepEqual(errors, []);
      return;
    }
    await lessonStates();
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
    await page.goto(base + '/lessons/offline');
    await capture('F029-empty', 'Chưa có bài học đã tải');
    const catalog = base + '/lessons?classId=' + fixture.course.id;
    await page.goto(catalog);
    await exact('Đã học 6 / 24 bài').waitFor();
    await capture('F023', 'Xác định vấn đề');
    const updateSchedule = (publishAt) =>
      app.get(Db).lesson.update({ where: { id: reading.id }, data: { publishAt } });
    try {
      await updateSchedule(new Date(Date.now() + 86400000));
      await page.reload();
      await capture('F023-locked', 'Bài học chưa mở');
      await exact('Đã học 6 / 24 bài').waitFor();
      assert.equal(await exact('Xác định vấn đề').count(), 0);
      await exact('Bài học chưa mở').click();
      await page.getByText(/^Bài 08 · Mở lúc/).waitFor();
    } finally {
      await updateSchedule(reading.publishAt);
    }
    const portrait = base + '/lessons/video/' + videoLesson.id;
    await duringLoad(
      '**/v1/files/*/raw?*',
      () => page.goto(portrait),
      'F024-loading',
      'Đang tải video...',
    );
    const player = page.locator('video').first();
    await player.waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector('video')?.duration === 720 &&
        document.querySelector('video').currentTime >= 99,
    );
    await exact('01:40 / 12:00').waitFor();
    await exact('GV ' + fixture.lecturer.fullName + ' · Video 12 phút').waitFor();
    await capture('F024-paused', 'Tạm dừng');
    await button('Phát video');
    await page.waitForFunction(() => document.querySelector('video').currentTime > 100.1);
    await capture('F024', 'Đang phát');
    assert.equal(await player.evaluate((v) => v.paused), false);
    const savedTime = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/progress'),
    );
    await button('Tạm dừng video');
    assert.equal((await savedTime).status(), 201);
    await button('Tốc độ phát');
    await exact('1.25×').waitFor();
    await button('Ghi chú');
    await capture('F028', '▶ 05:20');
    await exact('+ Ghi chú tại 01:40').waitFor();
    await page.getByRole('button', { name: 'Sửa ghi chú', exact: true }).first().click();
    await capture('F028-edit', 'Mốc video · 01:40');
    await button('Hủy chỉnh sửa');
    await exact('▶ 05:20').click();
    await exact('05:20 / 12:00').waitFor();
    await button('Bài sau →');
    const waitForImage = () =>
      page.waitForFunction(() =>
        Array.from(document.images).some(
          (img) => img.src.startsWith('blob:') && img.naturalWidth === 1152,
        ),
      );
    await waitForImage();
    await capture('F026', '08. Xác định vấn đề');
    await button('Đánh dấu đã học');
    await button('Ở lại bài học');
    await page.reload();
    await waitForImage();
    await capture('F026-done', '✓ Đã học · Tiến độ đã được lưu');
    await page.route('**/v1/files/*/raw?*', (route) => route.abort('failed'), { times: 1 });
    await page.goto(portrait);
    await capture('F024-error', 'Thử phát lại');
    await button('Thử phát lại');
    await player.waitFor();
    await verifyPdf();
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
    const db = app.get(Db);
    const localDay = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    await db.assignment.update({
      where: { id: fixture.today.id },
      data: {
        published: true,
        dueAt: new Date(localDay + 'T23:59:59.999+07:00'),
        createdAt: new Date(),
      },
    });
    await page.goto(base + '/assignments');
    await capture('F031', '1 bài đến hạn hôm nay');
    await exact('Cần làm · 3 bài').waitFor();
    await exact('Tất cả lớp học').click();
    await button(name);
    await exact('Cần làm · 3 bài').waitFor();
    await exact('Quá hạn').first().click();
    await exact('Kiểm tra · ' + title).waitFor();
    await page.goto(base + '/assignments/essay/' + fixture.today.id);
    await capture('F032', 'Soạn bài làm');
    await button('Soạn bài làm');
    await page.getByLabel('Nội dung bài làm').fill('Bản nháp cần kiểm tra trước khi nộp.');
    await button('Kiểm tra trước khi nộp');
    await capture('F035', 'Xác nhận nộp bài?');
    await button('Nộp bài ngay');
    await exact('Bài làm đã được gửi!').waitFor();
    await button('Hủy nộp bài');
    await exact('Soạn bài làm').waitFor();
    await exact('Bản nháp cần kiểm tra trước khi nộp.').waitFor();
    assert.equal(
      await db.submission.count({
        where: { assignmentId: fixture.today.id, withdrawnAt: null },
      }),
      0,
    );
    await db.assignment.update({ where: { id: fixture.essay.id }, data: { published: true } });
    await page.goto(base + '/assignments/compose/' + fixture.essay.id);
    await page
      .getByLabel('Nội dung bài làm')
      .fill(
        'Em chọn ứng dụng Nét Học. Người dùng là sinh viên muốn theo dõi bài tập và chủ động sắp xếp thời gian học…',
      );
    await button('Lưu bản nháp');
    await exact('Đã lưu bản nháp').waitFor();
    await page.reload();
    await capture('F033-draft', 'Bản nháp');
    const large = page.waitForEvent('filechooser');
    await exact('Thêm tệp bài làm').click();
    await (
      await large
    ).setFiles({
      name: 'large.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(20 * 1024 * 1024 + 1),
    });
    await capture('F033-large', 'Tệp large.pdf vượt quá giới hạn 20 MB cho phép.');
    const chooseFile = page.waitForEvent('filechooser');
    await exact('Thêm tệp bài làm').click();
    const PDF = backend('pdfkit');
    const doc = new PDF(),
      chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    const ended = new Promise((resolve) => doc.on('end', resolve));
    doc.text('Persona').addPage().text('Interview').addPage().text('Findings');
    doc.end();
    await ended;
    const picker = await chooseFile;
    await duringLoad(
      '**/v1/files/*/bytes',
      () =>
        picker
          .setFiles({
            name: 'Bai_lam_Minh_Anh.pdf',
            mimeType: 'application/pdf',
            buffer: Buffer.concat(chunks),
          })
          .then(() => page.getByText(/^Đang tải tệp lên… \d+%$/).waitFor()),
      'F033-uploading',
    );
    await exact('Bai_lam_Minh_Anh.pdf').waitFor();
    await button('Kiểm tra trước khi nộp');
    await capture('F035-late', 'Xác nhận nộp muộn?');
    await button('Tiếp tục nộp bài');
    await capture('F036-late', 'Bài làm đã được gửi!');
    const essayResult = await app.get(Db).submission.findFirstOrThrow({
      where: { assignmentId: fixture.essay.id, studentId: fixture.student.id },
      orderBy: { createdAt: 'desc' },
    });
    assert.equal(essayResult.late, true);
    for (const [state, tag, label] of [
      ['published', 'F032-graded', 'Đã chấm điểm'],
      ['returned', 'F032-returned', 'Giảng viên trả lại để làm lại'],
    ]) {
      await db.grade.create({
        data: {
          authorId: fixture.lecturer.id,
          submissionId: essayResult.id,
          state,
          score: 9,
          feedback: 'Hãy bổ sung dẫn chứng từ khảo sát người dùng.',
        },
      });
      await page.goto(base + '/assignments/essay/' + fixture.essay.id);
      await capture(tag, label);
    }
    await db.assignment.update({
      where: { id: fixture.closed.id },
      data: { opensAt: new Date(Date.now() + 3600000), dueAt: new Date(Date.now() + 7200000) },
    });
    await page.goto(base + '/assignments/quiz/' + fixture.closed.id);
    await capture('F037-upcoming', 'Chưa tới giờ mở bài');
    await db.assignment.update({
      where: { id: fixture.closed.id },
      data: { opensAt: fixture.closed.opensAt, dueAt: fixture.closed.dueAt },
    });
    await page.reload();
    await capture('F037-closed', 'Bài kiểm tra đã đóng');
    await page.goto(base + '/assignments/quiz/take/' + fixture.attempt.id);
    await exact(questions[0].prompt).waitFor();
    await capture('F038-selected', 'Gợi nhớ kiến thức');
    const attemptPath = '**/v1/attempts/' + fixture.attempt.id;
    await page.route(attemptPath, (route) =>
      route.request().method() === 'PATCH' ? route.abort('failed') : route.continue(),
    );
    await button(questions[0].options[1]);
    await capture('F038-disconnected', 'Kết nối lại');
    await page.unroute(attemptPath);
    const retried = page.waitForResponse(
      (r) =>
        r.request().method() === 'PATCH' && r.url().endsWith('/attempts/' + fixture.attempt.id),
    );
    await button('Kết nối lại');
    assert.equal((await retried).status(), 200);
    const restored = page.waitForResponse(
      (r) =>
        r.request().method() === 'PATCH' && r.url().endsWith('/attempts/' + fixture.attempt.id),
    );
    await button(questions[0].key[0]);
    assert.equal((await restored).status(), 200);
    await button('Câu tiếp theo →');
    await capture('F039-selected', questions[1].prompt);
    await button(questions[1].key[0]);
    await button(questions[1].key[1]);
    await capture('F039', questions[1].prompt);
    await button(questions[1].key[0]);
    await button(questions[1].key[1]);
    await button('Câu tiếp theo →');
    await capture('F040', '8 / 200 ký tự · Đã lưu tự động');
    const short = page.getByLabel('Câu trả lời của bạn', { exact: true });
    await short.fill('');
    await capture('F040-blank', '0 / 200 ký tự · Đã lưu tự động');
    await short.fill(questions[2].key[0]);
    await exact('8 / 200 ký tự · Đã lưu tự động').waitFor();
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
    await button('Nộp bài kiểm tra');
    await capture('F042', 'Nộp bài kiểm tra?');
    await button('Tiếp tục làm bài');
    const expireIn = (ms) =>
      app.get(Db).attempt.update({
        where: { id: fixture.attempt.id },
        data: { expiresAt: new Date(Date.now() + ms) },
      });
    await expireIn(59000);
    await page.reload();
    await capture('F038-urgent', 'Còn 1 phút. Hãy kiểm tra và nộp bài.');
    await button('Câu tiếp theo →');
    await capture('F039-urgent', questions[1].prompt);
    await expireIn(6000);
    const submitted = page.waitForResponse(
      (r) =>
        r.request().method() === 'POST' &&
        r.url().endsWith('/attempts/' + fixture.attempt.id + '/submit'),
    );
    await duringLoad(
      attemptPath + '/submit',
      () => page.reload(),
      'F042-expired',
      'Hết giờ · Đang nộp bài',
    );
    assert.equal((await submitted).status(), 201);
    await capture('F043', 'Chờ GV công bố điểm');
    const result = await app
      .get(Db)
      .attempt.findUniqueOrThrow({ where: { id: fixture.attempt.id } });
    assert.ok(result.finishedAt);
    assert.deepEqual(result.answers[0], questions[0].key);
    assert.equal(result.score, 9);

    await attendance();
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
    await page.goto(base + '/assignments');
    await capture('F031-empty', 'Tuyệt vời! Bạn đã làm hết bài tập');
    await exact('Đã nộp').click();
    await capture('F031-submitted-empty', 'Chưa có bài nào đã nộp');
    await exact('Quá hạn').click();
    await capture('F031-overdue-empty', 'Không có bài quá hạn');
    await grades();
    await classModule();
    await management();
    await editor();
    await lessonUpload();
    await publication();
    await preview();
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
