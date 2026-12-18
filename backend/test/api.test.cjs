const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV = "test";
require("dotenv").config({ path: ".env.test", quiet: true });
assert.equal(new URL(process.env.DATABASE_URL).pathname, "/nethoc_test");
const { createApp } = require("../dist/main");
const { Db, hash, matches } = require("../dist/core");
let app, url, db;
before(async () => {
  app = await createApp();
  await app.listen(0, "127.0.0.1");
  url = await app.getUrl();
  db = app.get(Db);
});
after(async () => app?.close());
test("scrypt checks exact password", async () => {
  const value = await hash("testing");
  assert.equal(await matches("testing", value), true);
  assert.equal(await matches("Testing", value), false);
});
test("readiness, liveness and spec", async () => {
  for (const path of ["/health/live", "/health/ready", "/docs-json"]) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.success || data.openapi);
  }
  assert.ok((await db.user.count()) >= 4);
});

const { randomUUID } = require("node:crypto");
const { digest } = require("../dist/core");
const fs = require("node:fs");
const password = process.env.SEED_PASSWORD;
async function api(
  path,
  body,
  access,
  status,
  method = body ? "POST" : "GET",
  headers = {},
) {
  const res = await fetch(url + "/v1/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(access ? { Authorization: "Bearer " + access } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  assert.equal(
    res.status,
    status ?? (method === "POST" ? 201 : 200),
    path + " " + res.status + " " + (data.code ?? ""),
  );
  return data.data;
}
const sign = async (name) =>
  (await api("auth/login", { email: name + "@test.invalid", password })).tokens
    .accessToken;
test("identity, rotation, replay, logout and password reset", async () => {
  const email = randomUUID() + "@test.invalid",
    input = { email, password },
    reg = { ...input, fullName: "Test" };
  const read = () =>
    new URL(
      JSON.parse(fs.readFileSync(".local/mail/" + digest(email) + ".json"))
        .text,
    ).searchParams.get("token");
  await api("auth/me", null, null, 401);
  await api("auth/register", { ...reg, role: "lecturer" }, null, 400);
  await api("auth/register", reg);
  await api("auth/register", reg, null, 409);
  await api("auth/login", input, null, 403);
  await api("auth/verify-email", { token: read() });
  await api("auth/verify-email", { token: read() }, null, 401);
  await api("auth/login", { email, password: password + "!" }, null, 401);
  const login = async () => (await api("auth/login", input)).tokens;
  const a = await login();
  await api("users/me", { role: "lecturer" }, a.accessToken, 400, "PATCH");
  const b = (await api("auth/refresh", { refreshToken: a.refreshToken }))
    .tokens;
  await api("auth/me", null, a.accessToken, 401);
  await api("auth/me", null, b.accessToken);
  await api("auth/refresh", { refreshToken: a.refreshToken }, null, 401);
  await api("auth/me", null, b.accessToken, 401);
  const c = await login();
  await api("auth/logout", { refreshToken: c.refreshToken });
  await api("auth/me", null, c.accessToken, 401);
  const d = await login();
  const other = await login();
  const token = "ExpoPushToken[" + randomUUID() + "]";
  await api("devices", { token }, d.accessToken);
  await api("auth/logout", { refreshToken: other.refreshToken });
  assert.equal(await db.device.count({ where: { token } }), 1);
  assert.deepEqual(
    await api("auth/forgot-password", { email }),
    await api("auth/forgot-password", { email: "absent@test.invalid" }),
  );
  await api("auth/reset-password", { token: read(), password: randomUUID() });
  assert.equal(await db.device.count({ where: { token } }), 0);
  await api("auth/me", null, d.accessToken, 401);
  await api("auth/login", input, null, 401);
});
test("web session requires origin and cookie, never exposes refresh in JSON", async () => {
  const origin = process.env.WEB_ORIGIN;
  const response = await fetch(url + "/v1/auth/login", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ email: "a@test.invalid", password }),
  });
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly.*SameSite=Strict/);
  assert.equal((await response.json()).data.tokens.refreshToken, undefined);
  await api("auth/refresh", {}, null, 403, "POST", {
    origin: "https://other.invalid",
    cookie,
  });
  await api("auth/refresh", {}, null, 201, "POST", { origin, cookie });
});

test("provisioned identities have distinct roles and safe profiles", async () => {
  for (const [name, role] of [
    ["x", "lecturer"],
    ["b", "student"],
  ]) {
    const me = await api("auth/me", null, await sign(name));
    assert.equal(me.role, role);
    assert.ok(!me.passwordHash);
  }
});

const people = {};
async function actors() {
  if (!people.x)
    for (const n of ["x", "a", "y", "b"]) people[n] = await sign(n);
  return people;
}
async function course(x, autoJoin = false) {
  return api(
    "classes",
    { name: randomUUID(), subject: "Web", semester: "2026", autoJoin },
    x,
  );
}
test("school directory filters and manual request details stay distinct", async () => {
  const {a}=await actors();
  const token=randomUUID();
  const school=await db.school.create({data:{name:token,city:"QA city",level:"QA level"}});
  const path="schools?search="+token;
  const filters=await api("schools/filters",null,a);
  assert.ok(filters.cities.includes(school.city)&&filters.levels.includes(school.level));
  assert.deepEqual(await api(path+"&city=Unknown",null,a),[]);
  assert.equal((await api(path+"&level="+encodeURIComponent(school.level),null,a))[0].id,school.id);
  await api("users/me",{schoolId:school.id,schoolCity:"Example"},a,400,"PATCH");
  const previous=await api("auth/me",null,a);
  try{
    const result=await api("users/me",{schoolRequest:token,schoolCity:"Hà Nội",schoolLevel:"Đại học"},a,200,"PATCH");
    assert.equal(result.schoolId,null);
    assert.equal(result.schoolCity,"Hà Nội");
    assert.equal(result.schoolLevel,"Đại học");
  }finally{
    const restored=await api("users/me",{schoolId:previous.schoolId},a,200,"PATCH");
    assert.equal(restored.schoolCity,null);
    assert.equal(restored.schoolLevel,null);
  }
});

test("student setup validates private fields and joins atomically", async () => {
  const {x, a, b} = await actors();
  const cls = await course(x);
  const me = await api("auth/me", null, a);
  const patch = (value, status=200, actor=a) => api("users/me", value, actor, status, "PATCH");
  await patch({birthDate:"2025-02-29"},400);
  await patch({birthDate:"2999-01-01"},400);
  await patch({academicYear:5},400);
  await patch({classCode:cls.code},403,x);
  await patch({academicYear:2,classCode:"INVALID00001"},404);
  assert.equal((await api("auth/me",null,a)).academicYear,me.academicYear);
  try {
    const saved = await patch({birthDate:"2005-08-15",academicYear:4,classCode:cls.code});
    assert.equal(saved.birthDate.slice(0,10),"2005-08-15");
    assert.equal((await api("auth/me",null,a)).academicYear,4);
    assert.equal((await api("classes/join-preview",{code:cls.code},a)).status,"pending");
    await api("classes/"+cls.id,null,a,404);
    const [row]=await api("classes/"+cls.id+"/enrollments?status=pending",null,x);
    assert.ok(!("birthDate" in row.student) && !("academicYear" in row.student));
    const kind="avatar",resourceId=me.id,requestId=randomUUID();
    await api("files",{kind,resourceId,requestId},b,404);
    const {id}=await api("files",{kind,resourceId,requestId},a);
    const upload = async (bytes,type)=>{
      const data=new FormData();
      data.append("file",new Blob([bytes],{type}),"profile");
      return (await fetch(url+"/v1/files/"+id+"/bytes",{method:"POST",body:data,headers:{authorization:"Bearer "+a}})).status;
    };
    assert.equal(await upload("%PDF-1.7\n%%EOF","application/pdf"),415);
    assert.equal(await upload(fs.readFileSync("../assets/images/favicon.png"),"image/png"),201);
    await api("files/"+id+"/ticket",{},b,404);
    await api("files/avatar/"+resourceId+"/list",null,b,404);
    assert.equal((await api("files/avatar/"+resourceId+"/list",null,a))[0].id,id);
    await api("files/"+id,null,a,200,"DELETE");
  } finally {
    await patch({birthDate:me.birthDate?.slice(0,10)??null,academicYear:me.academicYear});
  }
});

test("enrollment serializes joins, scopes roster and respects archive", async () => {
  const { x, a, y, b } = await actors();
  const { id, code, name } = await course(x);
  const path = "classes/" + id;
  const preview = (actor, joinCode = code, status) =>
    api("classes/join-preview", { code: joinCode }, actor, status);
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.deepEqual(await preview(a), {
    name, semester: "2026", autoJoin: false, lecturer: { fullName: "Demo X" },
    _count: { enrollments: 0 }, status: null, classId: null,
  });
  await preview(x, code, 403);
  await preview(a, "ab", 400);
  await api(path + "/enrollments", null, y, 404);
  await api(path, { archived: true }, y, 404, "PATCH");
  const join = () => api("classes/join", { code }, a);
  const [one, two] = await Promise.all([join(), join()]);
  assert.equal(one.status, "pending");
  assert.deepEqual(one, two);
  assert.equal((await preview(a)).status, "pending");
  assert.equal((await preview(b)).status, null);
  await api(path, null, a, 404);
  const decision = { studentId: one.studentId, status: "active" };
  await api(path + "/decision", decision, y, 404);
  await api(path + "/decision", decision, x);
  await api(path + "/decision", decision, x, 409);
  assert.equal((await api(path, null, a))._count.enrollments, 1);
  assert.equal((await preview(a)).classId, id);
  assert.equal((await preview(b)).classId, null);
  await api(path + "/enrollments", null, b, 404);
  await api(path + "/leave", {}, a);
  await api(path, null, a, 404);
  await api(path + "/invite", { email: "b@test.invalid" }, x);
  assert.equal((await api("classes/join", { code }, b)).status, "active");
  await api(path, { archived: true }, x, 200, "PATCH");
  const archived = await api("classes?archived=true", null, x);
  assert.ok(archived.length && archived.every((c) => c.archived));
  await api("classes/join", { code }, a, 409);
  await preview(a, code, 404);
  await api(path, { name: "oops" }, x, 409, "PATCH");
});

async function joined() {
  const { x, a, y, b } = await actors(),
    cls = await course(x, true);
  const join = (access) => api("classes/join", { code: cls.code }, access);
  const member = await join(a);
  return {
    x,
    a,
    y,
    b,
    cls,
    root: "classes/" + cls.id,
    join,
    studentId: member.studentId,
  };
}
test("Excel preview and invitations enforce scope, membership and atomic validation", async () => {
  const { x, y, a } = await actors();
  const cls = await course(x);
  const path = "classes/" + cls.id + "/invitations";
  const member = { name: "Student", contact: "a@test.invalid" };
  const preview = path + "/preview";
  await api(preview, [member], y, 404);
  await api(preview, [member], a, 403);
  await api(path, [member], y, 404);
  await api(path, [member], a, 403);
  const template = await fetch(url + "/v1/" + path + "/template", {
    headers: { authorization: "Bearer " + x },
  });
  assert.equal(template.status, 200);
  const { rosterSheet } = require("../dist/roster-sheet");
  const { workbook } = require("../dist/exports");
  assert.deepEqual(await rosterSheet(Buffer.from(await template.arrayBuffer())), []);
  const upload = async (bytes, expected) => {
    const form = new FormData();
    form.append("file", new Blob([bytes]), "roster.xlsx");
    const res = await fetch(url + "/v1/" + preview, {
      method: "POST", body: form, headers: { authorization: "Bearer " + x },
    });
    assert.equal(res.status, expected);
    return (await res.json()).data;
  };
  const rows = [["Họ tên", "Email/SĐT"], ["A & B", "a@test.invalid"], ["B","bad"], ["C","A@test.invalid"]];
  const seen = await upload(await workbook(rows), 201);
  assert.deepEqual(seen.map(r => r.valid), [true, false, false]);
  assert.equal(seen[0].name, "A & B");
  assert.equal(seen[0].studentId, undefined);
  await upload(Buffer.from("invalid"), 400);
  await upload(await workbook([["Incorrect heading"]]), 400);
  await upload(Buffer.alloc(1024 * 1024 + 1), 413);
  const zip = new (require("jszip"))();
  const xml = "xl/worksheets/sheet1.xml";
  zip.file("xl/sharedStrings.xml", "<sst><si><t>Họ tên</t></si><si><t>Email/SĐT</t></si></sst>");
  const headers = '<row><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>';
  const sheet = value => "<worksheet><sheetData>" + headers +
    '<row><c r="B2">' + value + "</c></row></sheetData></worksheet>";
  const packed = () => zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  zip.file(xml, sheet("<v>b@test.invalid</v>"));
  assert.equal((await upload(await packed(), 201))[0].contact, "b@test.invalid");
  zip.file(xml, sheet("<f>1+1</f>"));
  await upload(await packed(), 400);
  zip.file(xml, sheet("<v>" + "a".repeat(2200000) + "</v>"));
  await upload(await packed(), 400);
  await api(path, [member, { name: "Invalid", contact: "bad" }], x, 409);
  await api(path, [member, member], x, 409);
  await api(path, [{ ...member, valid: true }], x, 400);
  assert.equal(await db.enrollment.count({ where: { classId: cls.id } }), 0);
  assert.equal((await api(path, [member], x)).invited, 1);
  await api(path, [member], x, 409);
  const enrolled = await db.enrollment.findMany({ where: { classId: cls.id } });
  assert.equal(enrolled.length, 1);
  assert.equal(enrolled[0].status, "invited");
  await api("classes/" + cls.id, null, a, 404);
  await api("classes/" + cls.id, { archived: true }, x, 200, "PATCH");
  await api(path, [{ name: "B", contact: "b@test.invalid" }], x, 409);
});

test("roster search, private lecturer notes and removal stay within the class", async () => {
  const { x, a, b, y } = await actors();
  const cls = await course(x);
  const root = "classes/" + cls.id;
  const studentId = (await api("auth/me", null, a)).id;
  await db.enrollment.create({ data: { classId: cls.id, studentId, status: "active" } });
  const path = root + "/enrollments/" + studentId;
  const note = { content: "Follow up next week" };
  const search = root + "/enrollments?search=a%40test.invalid";
  const [match] = await api(search, null, x);
  assert.equal(match.studentId, studentId);
  assert.equal(match.student.email, undefined);
  assert.equal(match.student.phone, undefined);
  assert.deepEqual(await api(search, null, a), []);
  await api(path, null, a, 403);
  await api(path, null, y, 404);
  await api(path + "/note", note, y, 404, "PATCH");
  await api(path + "/note", note, a, 403, "PATCH");
  await api(path + "/note", { content: "X".repeat(1001) }, x, 400, "PATCH");
  await api(path + "/note", note, x, 200, "PATCH");
  assert.equal((await api(path, null, x)).note, note.content);
  assert.ok(!JSON.stringify(await api(root + "/enrollments", null, a)).includes(note.content));
  await api(path + "/remove", {}, y, 404);
  await api(path + "/remove", {}, b, 403);
  await api(path + "/remove", {}, x);
  await api(path + "/remove", {}, x, 409);
  await api(root, null, a, 404);
  await api(path, null, x, 404);
  await api(path + "/note", note, x, 404, "PATCH");
});

test("visibility, notes, progress and archive", async () => {
  const { x, a, b, root, join, studentId, cls } = await joined();
  const input = { title: "Topic", content: "Private class text" };
  const future = new Date(Date.now() + 86400000).toISOString();
  const hidden = await api(
    root + "/announcements",
    { ...input, publishAt: future },
    x,
  );
  await api("announcements/" + hidden.id, null, a, 404);
  const post = await api(root + "/announcements", input, x);
  const link = "announcements/" + post.id;
  await api(link, null, b, 404);
  await api(link + "/comments", { content: "hello" }, a);
  assert.equal((await api(link, null, x)).comments.length, 1);
  const draft = { ...input, chapter: "First", order: 1, kind: "reading", draftId: randomUUID() };
  const l = await api(root + "/lessons", draft, x);
  assert.equal((await api(root + "/lessons",draft,x)).id,l.id);
  await api(root + "/lessons",{...draft,title:"Stale"},x,409);
  await api("lessons/"+l.id,{title:"Stale",expectedUpdatedAt:new Date(0).toISOString()},x,409,"PATCH");
  await api("lessons/"+l.id,{title:l.title,expectedUpdatedAt:l.updatedAt},x,200,"PATCH");
  const path = "lessons/" + l.id;
  await api(path, null, a, 404);
  const outline = root + "/lessons?outline=true";
  assert.deepEqual(await api(outline, null, a), { rows: [], completed: 0, total: 0 });
  await api(path, { publishAt: future }, x, 200, "PATCH");
  await api(path, null, a, 404);
  await api(outline, null, b, 404);
  assert.deepEqual(await api(root + "/lessons", null, a), []);
  const { rows: [locked], total, completed } = await api(outline, null, a);
  assert.equal(total, 1);
  assert.equal(completed, 0);
  assert.deepEqual(locked, { order: 1, unlockAt: future, chapter: { id: l.chapterId }, progress: [] });
  await api(path, { publishAt: new Date().toISOString() }, x, 200, "PATCH");
  await api(path, null, b, 404);
  const next = await api(root + "/lessons", {
    ...input, chapter: "First", order: 2, kind: "video", publishAt: future,
  }, x);
  assert.equal((await api(path, null, a)).next, null);
  const preview=outline+"&preview="+l.id;
  await api(preview,null,a,403);
  const previewRows=await api(preview,null,x);
  assert.equal(previewRows.rows.length,1);
  assert.equal(previewRows.chapters[0]._count.lessons,1);
  await api(path+"/preview-notes",{seconds:5,content:"Preview"},a,403);
  const privateNote=await api(path+"/preview-notes",{seconds:5,content:"Preview"},x);
  assert.equal((await api(path,null,a)).notes.length,0);
  assert.equal((await api(path,null,x)).notes[0].id,privateNote.id);
  await api("notes/"+privateNote.id,null,a,404,"DELETE");
  await api("notes/"+privateNote.id,null,x,200,"DELETE");
  await api(path+"/progress",{completed:true},x,403);
  await api("lessons/" + next.id, { publishAt: new Date().toISOString() }, x, 200, "PATCH");
  assert.equal((await api(path, null, a)).next.id, next.id);
  assert.equal((await api("lessons/" + next.id, null, a)).previous.id, l.id);
  await api(path + "/notes", { seconds: 2, content: "a".repeat(1001) }, a, 400);
  const n = await api(path + "/notes", { seconds: 2, content: "only A" }, a);
  const firstCompletion = await api(path + "/progress", { completed: true }, a);
  assert.ok(firstCompletion.completedAt);
  assert.equal((await api(path + "/progress", { seconds:4, completed:true }, a)).completedAt,firstCompletion.completedAt);
  const viewed = await api(path + "/progress", {}, a);
  assert.equal(viewed.seconds,4);
  assert.equal(viewed.completed,true);
  const management = await api(outline, null, x);
  assert.equal(management.rows[0]._count.progress, 1);
  assert.equal(management.chapters[0]._count.lessons, 2);
  const chapters = root + "/chapters";
  await api(chapters, {title:"Second"}, a, 403);
  const empty = await api(chapters, {title:"Second"}, x);
  const reorder = root + "/lesson-order";
  const swap = {kind:"lesson",source:next.id,target:l.id};
  await api(reorder,swap,a,403,"PATCH");
  await api(reorder,{...swap,target:randomUUID()},x,409,"PATCH");
  await api(reorder,swap,x,200,"PATCH");
  assert.equal((await api(outline,null,a)).rows[0].id, next.id);
  assert.equal((await api(path,null,a)).previous.id, next.id);
  await api(reorder,{kind:"chapter",source:empty.id,target:l.chapterId},x,200,"PATCH");
  assert.equal((await api(outline,null,x)).chapters[0].id, empty.id);
  await api(reorder,swap,x,200,"PATCH");
  const badges = await api("grades/achievements", null, a);
  assert.equal(badges.firstLesson,true);
  assert.equal(badges.badges.length,6);
  await api("grades/achievements", null, x, 403);
  await join(b);
  const board = root + "/announcements";
  const restricted = { ...input, recipientIds: [studentId], commentsDisabled: true };
  await api(board, { ...input, recipientIds: [] }, x, 400);
  await api(board, { ...input, recipientIds: [randomUUID()] }, x, 409);
  await api(board, { ...input, recipientIds: [studentId, studentId] }, x, 409);
  await api(board, { ...input, publishAt: new Date(0).toISOString() }, x, 409);
  const draftFile = { kind: "announcementDraft", resourceId: cls.id, requestId: randomUUID() };
  await api("files", draftFile, a, 403);
  const { id: fileId } = await api("files", draftFile, x);
  const { docx } = require("../dist/docx");
  const upload = async (bytes) => {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type: docx }), "Homework.docx");
    return (await fetch(url + "/v1/files/" + fileId + "/bytes", {
      method: "POST", body: form, headers: { Authorization: "Bearer " + x },
    })).status;
  };
  assert.equal(await upload(Buffer.from("not a word document")), 415);
  const zip = new (require("jszip"))();
  const ns = "http://schemas.openxmlformats.org/";
  zip.file("[Content_Types].xml", '<Types xmlns="' + ns + 'package/2006/content-types"><Override PartName="/word/document.xml" ContentType="' + docx + '.main+xml"/></Types>');
  zip.file("_rels/.rels", '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file("word/document.xml", '<w:document xmlns:w="' + ns + 'wordprocessingml/2006/main"><w:body><w:p/></w:body></w:document>');
  zip.file("word/vbaProject.bin", "blocked");
  assert.equal(await upload(await zip.generateAsync({type: "nodebuffer"})), 415);
  zip.remove("word/vbaProject.bin");
  assert.equal(await upload(await zip.generateAsync({type: "nodebuffer"})), 201);
  const ticket = "files/" + fileId + "/ticket";
  await api(ticket, {}, a, 403);
  const target = await api(board, { ...restricted, fileId, publishAt: future }, x);
  await api(board, { ...restricted, fileId }, x, 409);
  const item = "announcements/" + target.id;
  await api(item, null, a, 404);
  await api(ticket, {}, a, 404);
  const event = "announcement:" + target.id;
  assert.equal(await db.notification.count({where: {event}}), 0);
  await db.announcement.update({where: {id: target.id}, data: {publishAt: new Date()}});
  const delivery = app.get(require("../dist/delivery").Delivery);
  await delivery.tick();
  await delivery.tick();
  assert.deepEqual((await db.notification.findMany({where: {event}})).map(n => n.userId), [studentId]);
  await api(item, null, b, 404);
  await api(item + "/comments", { content: "no access" }, b, 404);
  await api(item + "/comments", { content: "disabled" }, a, 409);
  await api(ticket, {}, b, 404);
  await api(ticket, {}, a);
  assert.equal((await api(item, null, a)).recipientIds, undefined);
  assert.equal((await api(item, null, a)).commentsDisabled, true);
  assert.equal((await api(board, null, a)).find(p => p.id === target.id).recipientIds, undefined);
  assert.ok(!(await api(board, null, b)).some(p => p.id === target.id));
  assert.notEqual((await api("home", null, b)).announcement?.id, target.id);
  assert.equal((await api("home", null, a)).announcement?.id, target.id);
  const instant = await api(board, restricted, x);
  assert.deepEqual((await db.notification.findMany({where: {event: "announcement:" + instant.id}})).map(n => n.userId), [studentId]);
  const other = await api(path, null, b);
  const page = await api(outline + "&skip=1&take=1", null, a);
  assert.equal(page.total, 2);
  assert.equal(page.rows[0].id, next.id);
  assert.equal(page.completed, 1);
  assert.equal((await api(outline, null, b)).completed, 0);
  assert.deepEqual(other.notes, []);
  assert.deepEqual(other.progress, []);
  await api("notes/" + n.id, null, b, 404, "DELETE");
  assert.equal((await api(path, null, a)).progress[0].completed, true);
  await api(root, { archived: true }, x, 200, "PATCH");
  await api(link + "/comments", { content: "blocked" }, a, 409);
});

function essay(overrides = {}) {
  return {
    title: "Essay",
    instructions: "Explain",
    kind: "essay",
    opensAt: new Date(Date.now() - 60000).toISOString(),
    dueAt: new Date(Date.now() + 3600000).toISOString(),
    published: true,
    ...overrides,
  };
}
test("essay drafts are private, versioned and submitted with exactly the reviewed files", async () => {
  const { root, x, a, b, join } = await joined();
  await join(b);
  const task = await api(root + "/assignments", essay(), x);
  const path = "assignments/" + task.id;
  const save = path + "/draft";
  const send = save + "/submit";
  const blank = await api(save, { content: "" }, a);
  await api(
    send,
    { draftId: blank.id, version: blank.version, files: [] },
    a,
    409,
  );
  await api(save, { content: "stale" }, a, 409);
  await api(save, { content: "teacher" }, x, 403);
  await api(
    save,
    { content: "bad", version: blank.version, link: "http://example.org" },
    a,
    400,
  );
  const draft = await api(
    save,
    { content: "revised", version: blank.version },
    a,
  );
  assert.equal((await api(path, null, a)).draft.content, "revised");
  assert.equal((await api(path, null, b)).draft, null);
  assert.equal((await api(path, null, x)).draft, undefined);
  const file = {
    kind: "essayDraft",
    resourceId: draft.id,
    requestId: randomUUID(),
  };
  await api("files", file, b, 404);
  await api("files", file, x, 404);
  const item = await api("files", file, a);
  const files = "files/essayDraft/" + draft.id + "/list";
  await api(files, null, b, 404);
  const form = new FormData();
  form.append(
    "file",
    new Blob([fs.readFileSync("../assets/images/favicon.png")], {
      type: "image/png",
    }),
    "page.png",
  );
  const upload = await fetch(url + "/v1/files/" + item.id + "/bytes", {
    method: "POST",
    body: form,
    headers: { authorization: "Bearer " + a },
  });
  assert.equal(upload.status, 201);
  await api("files/" + item.id + "/ticket", {}, x, 404);
  const body = { draftId: draft.id, version: draft.version, files: [item.id] };
  await api(send, body, b, 404);
  await api(send, { ...body, version: blank.version }, a, 409);
  await api(send, { ...body, files: [] }, a, 409);
  await api(send, { ...body, files: [randomUUID()] }, a, 409);
  assert.equal((await api(path, null, x)).submittedCount, 0);
  assert.equal((await api(path, null, a)).draft.files[0].filename, "page.png");
  const [one, two] = await Promise.all([
    api(send, body, a),
    api(send, body, a),
  ]);
  assert.equal(one.id, two.id);
  assert.equal((await api(path, null, a)).draft, null);
  const work = await api(path, null, x);
  assert.equal(work.submissions.length, 1);
  assert.equal(work.submissions[0].files[0].id, item.id);
  await api(files, null, a, 404);
  await api("files/" + item.id + "/ticket", {}, x);
  await api("files/" + item.id + "/ticket", {}, b, 404);
  await api("files/" + item.id, null, a, 409, "DELETE");
  await api(
    "files",
    { kind: "submission", resourceId: one.id, requestId: randomUUID() },
    a,
    409,
  );
  await api(save, { content: "again" }, a, 409);
  const cancel = "submissions/" + one.id + "/withdraw";
  await api(cancel, {}, b, 404);
  await api(cancel, {}, x, 403);
  const restored = await api(cancel, {}, a);
  await api(cancel, {}, a, 409);
  await api(send, body, a, 409);
  await api("files/" + item.id + "/ticket", {}, x, 404);
  assert.equal((await api(path, null, x)).submittedCount, 0);
  const queue = () => api("grading-queue?classId=" + task.classId, null, x);
  assert.equal((await queue()).total, 0);
  const saved = (await api(path, null, a)).draft;
  assert.equal(saved.id, restored.draftId);
  assert.equal(saved.content, draft.content);
  assert.equal(saved.files[0].id, item.id);
  const again = await api(
    send,
    { draftId: saved.id, version: saved.version, files: [item.id] },
    a,
  );
  assert.notEqual(again.id, one.id);
  assert.equal((await queue()).total, 1);
  const graded = "submissions/" + again.id;
  await api(graded + "/grade", { score: 7, feedback: "Good" }, x);
  await api(graded + "/withdraw", {}, a, 409);
});

test("targeted essay, retry and graded revision", async () => {
  const { root, x, a, b, y, join, studentId } = await joined();
  await join(b);
  const add = (data) => api(root + "/assignments", essay(data), x);
  const task = await add({ targetIds: [studentId], published: false });
  const lesson = { title: "Linked", content: "Read", kind: "reading", chapter: "One",
    order: 1, publishAt: new Date().toISOString(), assignmentId: task.id };
  const otherClass = await course(x, true);
  await api("classes/" + otherClass.id + "/lessons", lesson, x, 404);
  const linked = await api(root + "/lessons", lesson, x);
  const lessonPath = "lessons/" + linked.id;
  await api(lessonPath, { assignmentId: randomUUID() }, x, 404, "PATCH");
  const assignmentMeta = (await api(lessonPath, null, x)).assignment;
  assert.equal(assignmentMeta.id, task.id);
  assert.equal("questions" in assignmentMeta, false);
  assert.equal((await api(lessonPath, null, a)).assignment, null);
  const path = "assignments/" + task.id;
  await api(path, null, a, 404);
  await api(path + "/publish", {}, x);
  await api(path, null, b, 404);
  assert.equal((await api(lessonPath, null, a)).assignment.id, task.id);
  const otherView = await api(lessonPath, null, b);
  assert.equal(otherView.assignment, null);
  assert.equal(otherView.assignmentId, undefined);
  assert.equal((await api(root + "/lessons", null, b))[0].assignmentId, undefined);
  await api(lessonPath, { assignmentId: null }, x, 200, "PATCH");
  assert.equal((await api(lessonPath, null, a)).assignment, null);
  const body = { content: "A", requestId: randomUUID() };
  const submit = () => api(path + "/submissions", body, a);
  const [s, t] = await Promise.all([submit(), submit()]);
  assert.equal(s.id, t.id);
  await api(
    path + "/submissions",
    { ...body, requestId: randomUUID() },
    a,
    409,
  );
  const target = "submissions/" + s.id;
  const clsId = root.split("/")[1];
  const queue = () => api("grading-queue?classId=" + clsId, null, x);
  assert.equal((await queue()).rows[0].id, s.id);
  assert.equal((await queue()).total, 1);
  assert.equal((await queue()).byClass[clsId], 1);
  await api("grading-queue", null, a, 403);
  await api("grading-queue?classId=" + clsId, null, y, 404);
  const grade = { score: 8, feedback: "Good" };
  await api(target + "/grade", grade, y, 404);
  await api(target + "/grade", { ...grade, score: 11 }, x, 400);
  await api(target + "/grade", grade, x);
  assert.equal((await queue()).gradedByClass[clsId], 1);
  assert.deepEqual((await api(path, null, a)).submissions[0].grades, []);
  assert.equal((await queue()).total, 0);
  const workList = () => api(root + "/assignments", null, a);
  const beforeRelease = (await workList()).find((row) => row.id === task.id);
  assert.equal(beforeRelease.status, "submitted");
  const catalog = await api(
    root + "/assignments?tab=submitted&take=1",
    null,
    a,
  );
  assert.equal(catalog.total, 1);
  assert.equal(catalog.rows[0].score, null);
  assert.equal(catalog.rows[0].id, task.id);
  assert.equal((await api(root + "/assignments?tab=todo", null, a)).total, 0);
  assert.equal(
    (await api(root + "/assignments?tab=submitted", null, b)).total,
    0,
  );
  await api(root + "/assignments?tab=todo", null, x, 403);
  assert.equal(beforeRelease.score, null);
  assert.ok(!beforeRelease.submissions && !beforeRelease.attempts);
  assert.ok(
    !(await api(root + "/assignments", null, b)).some(
      (row) => row.id === task.id,
    ),
  );
  await api(target + "/release", {}, x);
  assert.equal((await api(path, null, a)).submissions[0].grades[0].score, 8);
  const afterRelease = (await workList()).find((row) => row.id === task.id);
  assert.equal(afterRelease.status, "graded");
  assert.equal(afterRelease.score, 8);
  const rubric = [
    { title: "Content", earned: 4, maximum: 6 },
    { title: "Form", earned: 3, maximum: 4 },
  ];
  await api(
    target + "/grade",
    { feedback: "", rubric: rubric.slice(0, 1) },
    x,
    400,
  );
  await api(target + "/grade", { ...grade, rubric }, x, 400);
  await api(target + "/grade", { feedback: "Ready", rubric }, x);
  assert.equal((await api(path, null, a)).submissions[0].grades[0].score, 8);
  await api(target + "/release", {}, x);
  const revision = (await api(path, null, a)).submissions[0].grades[0];
  assert.equal(revision.score, 7);
  assert.match(revision.feedback, /Content · 4\/6/);
  const late = await add({ dueAt: new Date(Date.now() - 10000).toISOString() });
  await api("assignments/" + late.id + "/submissions", body, a, 409);
  const repeated = await add({ resubmit: true });
  for (const who of [a, b, a])
    await api(
      "assignments/" + repeated.id + "/submissions",
      { ...body, requestId: randomUUID() },
      who,
    );
  assert.equal(
    (await api("assignments/" + repeated.id, null, x)).submittedCount,
    2,
  );
});
test("quiz attempts never trust client scores, deadlines or forged keys", async () => {
  const { root, x, a, b, join } = await joined();
  await join(b);
  const q = {
    type: "single",
    prompt: "Q1",
    options: ["y", "n"],
    key: ["y"],
    hint: "consider the question",
    explanation: "why",
  };
  const input = essay({
    kind: "quiz",
    questions: [
      q,
      { ...q, type: "multiple", key: ["y", "n"] },
      { ...q, type: "short", options: [], key: ["Ok"] },
    ],
    attemptsAllowed: 2,
    showKeys: true,
  });
  const task = await api(root + "/assignments", input, x);
  const path = "assignments/" + task.id;
  assert.ok(!(await api(path, null, a)).questions);
  const start = () => api(path + "/attempts", {}, a);
  const at = await start(),
    url = "attempts/" + at.id;
  assert.equal(at.id, (await start()).id);
  assert.equal(at.title, task.title);
  assert.equal(at.attemptsAllowed, 2);
  assert.ok(Date.parse(at.startedAt) <= Date.parse(at.serverTime));
  assert.ok(!at.questions[0].key && !at.questions[0].explanation);
  assert.equal(at.questions[0].hint, q.hint);
  await api(url, { answers: [[], [], ["a".repeat(201)]] }, a, 400, "PATCH");
  await api(url, { answers: [[], [], ["a".repeat(200)]] }, a, 200, "PATCH");
  await api(url, null, b, 404);
  await api(url, { score: 10, answers: [] }, a, 400, "PATCH");
  await api(url, { answers: [["z"], [], []] }, a, 400, "PATCH");
  const values = [["y"], ["n", "y"], [" ok "]];
  await api(url, { answers: values }, a, 200, "PATCH");
  assert.deepEqual((await api(url, null, a)).answers, values);
  const end = () => api(url + "/submit", {}, a);
  const [r, s] = await Promise.all([end(), end()]);
  assert.equal(r.finishedAt, s.finishedAt);
  assert.equal(r.score, null);
  assert.ok(!r.questions[0].key);
  const second = await start();
  await db.attempt.update({
    where: { id: second.id },
    data: { expiresAt: new Date(0) },
  });
  await api("attempts/" + second.id, { answers: values }, a, 409, "PATCH");
  await api("attempts/" + second.id, null, a);
  await api(path + "/attempts", {}, a, 409);
  const grade = async (student) => (await api(root + "/report", null, student)).rows[0].grades.find(g=>g.id===task.id);
  const hidden=await grade(a);
  assert.equal(hidden.gradedAt,undefined);
  assert.equal(hidden.attemptId,undefined);
  assert.equal(hidden.score,null);
  const released=await api(path + "/release", {}, x);
  assert.ok(released.releasedAt);
  assert.equal((await api(path + "/release", {}, x)).releasedAt,released.releasedAt);
  assert.equal((await grade(a)).attemptId,second.id);
  assert.equal((await grade(b)).attemptId,undefined);
  assert.equal((await api(url, null, a)).score, 10);
  const different = await api(
    root + "/assignments",
    { ...input, questions: [{ ...q, prompt: "Another" }] },
    x,
  );
  const final = await api("assignments/" + different.id + "/attempts", {}, b);
  assert.equal(final.questions[0].prompt, "Another");
  const done = await api(
    "attempts/" + final.id + "/submit",
    { answers: [["y"]] },
    b,
  );
  assert.deepEqual(done.answers, [["y"]]);
  assert.deepEqual(
    (await api("attempts/" + final.id + "/submit", { answers: [["n"]] }, b))
      .answers,
    [["y"]],
  );
});

test("attendance, leave and calculated reports", async (t) => {
  const { root, x, a, b, y, join, studentId } = await joined();
  const { studentId: other } = await join(b);
  const m = await api(
    root + "/sessions",
    {
      title: "Class",
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 3600000).toISOString(),
    },
    x,
  );
  const path = "sessions/" + m.id;
  assert.equal((await api(path, null, a)).id, m.id);
  await api(path, null, y, 404);
  assert.ok((await api("home", null, a)).meetings.some((meeting) => meeting.id === m.id));
  assert.ok(!(await api("home", null, y)).meetings.some((meeting) => meeting.id === m.id));
  const records = [
    { studentId, status: "absent" },
    { studentId: other, status: "present" },
  ];
  await api(
    path + "/attendance",
    { records: [...records, { studentId: randomUUID(), status: "absent" }] },
    x,
    409,
  );
  assert.equal(
    (await api(root + "/sessions", null, x))[0].attendance.length,
    0,
  );
  await api(path + "/attendance", { records }, x);
  assert.equal(
    (await api(root + "/sessions", null, a))[0].attendance.length,
    1,
  );
  const leave = await api(path + "/leave", { reason: "Sick" }, a);
  await api(path + "/leave", { reason: "again" }, a, 409);
  const list = "leave-requests?classId=" + root.split("/")[1];
  await api(list, null, a, 403);
  await api(list, null, y, 404);
  assert.equal((await api(list, null, x)).pendingCount, 1);
  assert.equal((await api(list, null, x)).rows[0].id, leave.id);
  const history = root + "/attendance-history?month=" +
    new Date(Date.parse(m.startsAt) + 7 * 3600000).toISOString().slice(0, 7);
  await api(history, null, a, 403);
  await api(history, null, y, 404);
  assert.equal((await api(history, null, x))[0].absent, 1);
  const decision = "leave/" + leave.id;
  await api(decision, { status: "approved" }, y, 404);
  await api(decision, { status: "approved" }, x);
  const processed = await api(list + "&processed=true", null, x);
  assert.equal(processed.pendingCount, 0);
  assert.equal(processed.processedCount, 1);
  assert.equal(processed.rows[0].status, "approved");
  assert.equal((await api(history, null, x))[0].excused, 1);
  await api(path + "/attendance", { records }, x, 409);
  await api(decision, { status: "rejected" }, x, 409);
  const w = await api(root + "/assignments", essay(), x);
  const sub = await api(
    "assignments/" + w.id + "/submissions",
    { requestId: "1", content: "Hello" },
    a,
  );
  await api("submissions/" + sub.id + "/grade", { score: 4, feedback: "" }, x);
  const report = () => api(root + "/report", null, a);
  assert.equal((await report()).rows[0].average, null);
  await api("submissions/" + sub.id + "/release", {}, x);
  const row = (await report()).rows[0];
  assert.equal(row.counts.excused, 1);
  assert.equal(row.average, 4);
  assert.equal(row.atRisk, true);
  const full = await api(root + "/report", null, x);
  assert.equal(full.submitted, 1);
  assert.equal(full.expected, 2);
  assert.deepEqual(full.distribution, [1, 0, 0]);
  const clsId = root.split("/")[1];
  const summary = (await api("grades/overview", null, a)).find((c) => c.id === clsId);
  assert.equal(summary.average, 4);
  assert.equal(summary.scored, 1);
  assert.equal(summary.submitted, 1);
  assert.equal(summary.onTime, 1);
  const otherSummary = (await api("grades/overview", null, b)).find((c) => c.id === clsId);
  assert.equal(otherSummary.average, null);
  assert.equal(otherSummary.submitted, 0);
  await api("grades/overview", null, x, 403);
  for (const skip of [0, 1]) {
    const page = await api(root + "/report?take=1&skip=" + skip, null, x);
    assert.equal(page.rows.length, 1);
    assert.equal(page.submitted, 1);
    assert.equal(page.expected, 2);
    assert.deepEqual(page.distribution, full.distribution);
  }
  const filtered = await api(root + "/report?studentId=" + other, null, x);
  assert.equal(filtered.expected, 1);
  assert.equal(filtered.submitted, 0);
  assert.deepEqual(filtered.distribution, [0, 0, 0]);
  await api(root + "/report?studentId=" + other, null, a, 409);
  await api(root + "/report", null, y, 404);
  await api(root + "/report?from=bad", null, x, 400);
  await t.test("Vietnam attendance month, private leave proof and separate revisions", async () => {
    const sessions = root + "/sessions";
    const create = (title, start) => api(sessions, {
      title,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(Date.parse(start) + 1800000).toISOString(),
    }, x);
    await create("September", "2098-09-30T23:00:00+07:00");
    const m = await create("October", "2098-10-01T00:00:00+07:00");
    await create("November", "2098-11-01T00:00:00+07:00");
    const month = sessions + "?month=2098-10";
    await api(month, null, x, 403);
    await api(sessions + "?month=2098-13", null, a, 400);
    assert.deepEqual((await api(month, null, a)).map(s => s.id), [m.id]);
    const path = "sessions/" + m.id + "/leave";
    const draft = await api(path, { reason: "", draft: true }, a);
    const proof = "files/leave/" + draft.id + "/list";
    await api(proof, null, x, 404);
    await api(proof, null, b, 404);
    assert.deepEqual((await api(month, null, b))[0].leaves, []);
    const teacher = async () => (await api(sessions, null, x)).find(row => row.id === m.id).leaves;
    assert.deepEqual(await teacher(), []);
    assert.equal((await api(list, null, x)).rows.length, 0);
    assert.equal((await api(sessions + "?meetingId=" + m.id, null, x)).length, 1);
    await api(path, {reason:"Forged", draftId:draft.id}, b, 409);
    await api(path, {reason:"Missing id"}, a, 409);
    const body = { reason:"Appointment", draftId:draft.id };
    const pending = await api(path, body, a);
    assert.equal(pending.id, draft.id);
    assert.ok(pending.submittedAt);
    assert.equal((await teacher())[0].reason, body.reason);
    await api(proof, null, x);
    await api("leave/" + draft.id, {status:"cancelled"}, b, 404);
    await api("leave/" + draft.id, {status:"cancelled"}, a);
    await api(proof, null, x, 404);
    const next = await api(path, {reason:"New appointment"}, a);
    assert.notEqual(next.id, pending.id);
    await api("leave/" + next.id, {status:"rejected",feedback:"Need evidence"}, x);
    const latest = await api(path, {reason:"With evidence"}, a);
    assert.notEqual(latest.id, next.id);
    const history = (await api(month, null, a))[0].leaves;
    assert.equal(history.find(l=>l.id === next.id).feedback, "Need evidence");
    assert.deepEqual(history.map(l=>l.status), ["pending","rejected","cancelled"]);
    const write = (endpoint, body) => fetch(url + "/v1/" + endpoint, {
      method: "POST",
      headers: { authorization: "Bearer " + x, "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then(r => r.status);
    const results = await Promise.all([
      write("leave/" + latest.id, { status: "approved" }),
      write("sessions/" + m.id + "/attendance", { records: [{ studentId, status: "present" }] }),
    ]);
    assert.deepEqual([...results].sort(), [201, 409]);
    const final = (await api(month, null, a))[0];
    assert.equal(final.attendance[0].status, results[0] === 201 ? "excused" : "present");
    assert.equal(final.leaves.find(l => l.id === latest.id).status, results[0] === 201 ? "approved" : "pending");
  });
});

test("private chat, group restrictions, Q&A, calendar and notifications", async () => {
  const { root, x, a, b, y, join, studentId, cls } = await joined();
  await join(b);
  const direct = await api(root + "/conversations", { peerId: studentId }, x);
  const group = await api(root + "/conversations", {}, x);
  const path = (c) => "conversations/" + c.id + "/messages";
  const body = { clientMessageId: randomUUID(), content: "Hello" };
  const msg = await api(path(direct), body, x);
  assert.equal((await api(path(direct), body, x)).id, msg.id);
  await api(path(direct), null, b, 404);
  await api(path(group), null, y, 404);
  await api("messages/" + msg.id, null, a, 404, "DELETE");
  const unread = async () =>
    (await api("conversations", null, a)).find((c) => c.id === direct.id);
  assert.equal((await unread()).unreadCount, 1);
  const more = await api(path(direct), { ...body, clientMessageId: randomUUID() }, x);
  const reply = await api(path(direct), { content: "Reply", clientMessageId: randomUUID() }, a);
  assert.equal((await unread()).unread, true);
  assert.equal((await unread()).unreadCount, 2);
  await api("conversations/" + direct.id + "/read", { seq: msg.seq }, a);
  assert.equal((await unread()).unreadCount, 1);
  await api("conversations/" + direct.id + "/read", { seq: reply.seq }, a);
  assert.equal((await unread()).unread, false);
  assert.equal((await unread()).unreadCount, 0);
  assert.ok(more.seq < reply.seq);
  const notice = (await api("notifications", null, a)).find(
    (n) => n.event === "message:" + msg.id,
  );
  assert.equal(
    (await api("notifications/" + notice.id + "/read", {}, b)).count,
    0,
  );
  const newNotices = await api("notifications?unread=true", null, a);
  assert.ok(newNotices.every((n) => !n.read));
  const count = await api("notifications/unread", null, a);
  await api("notifications/" + notice.id + "/read", {}, a);
  assert.equal(await api("notifications/unread", null, a), count - 1);
  const g = await api(path(group), body, a);
  await api("messages/" + g.id + "/pin", {}, a, 403);
  await api("messages/" + g.id + "/pin", {}, x);
  await api(root, { chatDisabled: true }, x, 200, "PATCH");
  await api(path(group), body, b, 409);
  const now = Date.now();
  const event = {
    title: "Study",
    startsAt: new Date(now).toISOString(),
    endsAt: new Date(now + 60000).toISOString(),
  };
  const e = await api("events", event, a);
  await api("events", { ...event, classId: cls.id }, x);
  const range = "events?from=" + event.startsAt + "&to=" + event.endsAt;
  assert.ok(!(await api(range, null, b)).some((v) => v.id === e.id));
  await api("events/" + e.id, null, b, 404, "DELETE");
  await api("events", { ...event, startsAt: event.endsAt }, a, 400);
  const lesson = await api(
    root + "/lessons",
    {
      title: "Topic",
      content: "Intro",
      chapter: "One",
      order: 1,
      kind: "reading",
      publishAt: event.startsAt,
    },
    x,
  );
  const questions = "lessons/" + lesson.id + "/questions";
  const q = await api(questions, { content: "How?" }, a);
  const ans = await api(
    "questions/" + q.id + "/answers",
    { content: "Here" },
    x,
  );
  const answer = "answers/" + ans.id;
  await api(answer + "/accept", {}, a, 403);
  await api(answer + "/accept", {}, x);
  for (let i = 0; i < 2; i++) await api(answer + "/vote", {}, a);
  assert.equal((await api(questions, null, a))[0].answers[0]._count.votes, 1);
  await api(root + "/leave", {}, a);
  await api(path(direct), null, a, 404);
  await api(questions, null, a, 404);
});

test("published class files respect owner, schedule and membership", async () => {
  const { root, x, a, b } = await joined();
  const { code } = await api(root, null, x);
  const settings = { courseCode: "MAT101.01", description: "Introduction" };
  await api(root, settings, a, 403, "PATCH");
  await api(root, { courseCode: "x".repeat(61) }, x, 400, "PATCH");
  await api(root, { description: "x".repeat(2001) }, x, 400, "PATCH");
  await api(root, { code: "CHANGE" }, x, 400, "PATCH");
  await api(root, settings, x, 200, "PATCH");
  const current = await api(root, null, a);
  assert.equal(current.code, code);
  assert.equal(current.courseCode, settings.courseCode);
  assert.ok((await api("classes?search=mat101.01", null, x)).some(c => c.id === current.id));
  assert.equal(current.description, settings.description);
  const post = { title: "Welcome", content: "Materials", reminder: "Prepare questions" };
  const visible = await api(root + "/announcements", post, x);
  const later = await api(root + "/announcements", {
    ...post, publishAt: new Date(Date.now() + 86400000).toISOString(),
  }, x);
  const seen = async () => (await api(root + "/announcements", null, x)).find(p => p.id === visible.id)._count.reads;
  await api("announcements/" + visible.id, null, x);
  await api("announcements/" + visible.id, null, b, 404);
  await api("announcements/" + later.id, null, a, 404);
  assert.equal(await seen(), 0);
  assert.equal((await api("announcements/" + visible.id, null, a)).reminder, post.reminder);
  await api("announcements/" + visible.id, null, a);
  assert.equal(await seen(), 1);
  assert.equal((await api(root + "/announcements", null, a))[0]._count.reads, undefined);
  const period = {
    title: "Session", startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 3600000).toISOString(), agenda: "Review",
  };
  await api(root + "/sessions", { ...period, meetingUrl: "https://meet.google.com.example.org/test" }, x, 400);
  const meeting = await api(root + "/sessions", { ...period, meetingUrl: "https://meet.google.com/abc-defg-hij" }, x);
  assert.equal((await api("sessions/" + meeting.id, null, a)).agenda, period.agenda);
  await api("sessions/" + meeting.id, null, b, 404);
  for (const [kind, item] of [["announcement", visible], ["announcement", later], ["meeting", meeting]]) {
    const payload = { kind, resourceId: item.id, requestId: randomUUID() };
    const list = "files/" + kind + "/" + item.id + "/list";
    await api("files", payload, a, item === later ? 404 : 403);
    const file = await api("files", payload, x);
    const data = new FormData();
    data.append("file", new Blob([fs.readFileSync("../assets/images/favicon.png")], {type:"image/png"}), "class.png");
    const uploaded = await fetch(url + "/v1/files/" + file.id + "/bytes", {
      method: "POST", body: data, headers: {authorization: "Bearer " + x},
    });
    assert.equal(uploaded.status, 201);
    assert.equal((await api(list, null, x))[0].filename, "class.png");
    await api(list, null, b, 404);
    await api("files/" + file.id + "/ticket", {}, b, 404);
    await api(list, null, a, item === later ? 404 : 200);
    await api("files/" + file.id + "/ticket", {}, a, item === later ? 404 : 201);
  }
  const resourceId = root.split("/")[1];
  const cover = { kind: "cover", resourceId, requestId: randomUUID() };
  await api("files", cover, a, 403);
  const file = await api("files", cover, x);
  async function send(bytes, type) {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type }), "cover.png");
    return (await fetch(url + "/v1/files/" + file.id + "/bytes", {
      method: "POST", body: form, headers: {authorization: "Bearer " + x},
    })).status;
  }
  assert.equal(await send("%PDF-1.4 %%EOF", "application/pdf"), 415);
  assert.equal(await send(Buffer.alloc(10485761), "image/png"), 413);
  assert.equal((await api(root, null, a)).coverId, null);
  assert.equal(await send(fs.readFileSync("../assets/images/favicon.png"), "image/png"), 201);
  assert.equal((await api(root, null, a)).coverId, file.id);
  assert.equal((await api("classes", null, x)).find(c => c.id === resourceId).coverId, file.id);
  await api("files/" + file.id + "/ticket", {}, a);
  await api("files/" + file.id + "/ticket", {}, b, 404);
  await api(root + "/leave", {}, a);
  assert.equal(await seen(), 0);
  await api("files/" + file.id + "/ticket", {}, a, 404);
  await api("files/meeting/" + meeting.id + "/list", null, a, 404);
  await api("files/announcement/" + visible.id + "/list", null, a, 404);
});

test("private object intent, sniff, retry, range, ticket and revocation", async () => {
  const { root, x, a, b, y, cls } = await joined();
  const lesson = await api(
    root + "/lessons",
    {
      title: "Media",
      content: "Test",
      chapter: "One",
      order: 1,
      kind: "reading",
      publishAt: new Date().toISOString(),
    },
    x,
  );
  const payload = {
    kind: "lesson",
    resourceId: lesson.id,
    requestId: randomUUID(),
  };
  await api("files", payload, a, 403);
  const intent = await api("files", payload, x);
  assert.equal(intent.id, (await api("files", payload, x)).id);
  const path = "files/" + intent.id;
  const upload = async (bytes) => {
    const data = new FormData();
    data.append("file", new Blob([bytes], { type: "image/png" }), "a.png");
    const r = await fetch(url + "/v1/" + path + "/bytes", {
      method: "POST",
      body: data,
      headers: { authorization: "Bearer " + x },
    });
    return r.status;
  };
  await api(path + "/ticket", {}, a, 404);
  assert.equal(await upload("html"), 415);
  assert.equal(await upload(Buffer.alloc(32 * 1024 * 1024 + 1)), 413);
  const bytes = fs.readFileSync("../assets/images/favicon.png");
  assert.equal(await upload(bytes), 201);
  assert.equal(await upload(bytes), 201);
  await api(path + "/ticket", {}, b, 404);
  const library = root + "/materials";
  await api(library, null, b, 404);
  const [material] = await api(library, null, a);
  assert.equal(material.id, intent.id);
  assert.equal(material.lesson.chapter.title, "One");
  assert.ok(!("objectKey" in material));
  const students = await api(root + "/enrollments?search=demo", null, a);
  assert.equal(students.length, 1);
  assert.ok(!("studentCode" in students[0].student));
  assert.deepEqual(await api(root + "/enrollments?search=none", null, a), []);
  const { path: link } = await api(path + "/ticket", {}, a);
  const file = url + "/v1" + link;
  const headers = { authorization: "Bearer " + a };
  assert.equal((await fetch(file)).status, 401);
  assert.equal(
    (await fetch(file, { headers: { authorization: "Bearer " + b } })).status,
    401,
  );
  assert.equal((await fetch(file + "x", { headers })).status, 401);
  const { JwtService } = require("@nestjs/jwt");
  const jwt = new JwtService({ secret: process.env.JWT_SECRET + ":download" });
  const { id, sid } = jwt.verify(new URL(file).searchParams.get("ticket"));
  const expired = jwt.sign({ id, sid }, { expiresIn: -1 });
  assert.equal(
    (await fetch(file.split("?")[0] + "?ticket=" + expired, { headers }))
      .status,
    401,
  );
  const response = await fetch(file, { headers });
  assert.equal(response.status, 200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
  assert.equal(
    (await fetch(file, { headers: { ...headers, range: "bytes=0-4" } })).status,
    206,
  );
  const createMedia = async()=> "files/"+(await api("files",{...payload,requestId:randomUUID()},x)).id;
  const video=await createMedia();
  const sendMedia=async(path,body,type,token=x)=>{
    const data=new FormData();
    data.append("file",new Blob([body],{type}),type==="video/mp4"?"lecture.mp4":"document.pdf");
    return fetch(url+"/v1/"+path+"/lesson-content",{method:"POST",headers:{authorization:"Bearer "+token},body:data});
  };
  const clip=fs.readFileSync("../test/portrait-lesson.mp4");
  assert.equal((await sendMedia(video,clip,"video/mp4",a)).status,403);
  assert.equal((await sendMedia(video,clip.subarray(0,90),"video/mp4")).status,415);
  assert.equal((await sendMedia(video,clip,"application/pdf")).status,415);
  const padding=Buffer.alloc(32*1024*1024);
  padding.writeUInt32BE(padding.length);
  padding.write("free",4);
  const large=Buffer.concat([clip,padding]);
  const uploaded=await sendMedia(video,large,"video/mp4");
  assert.equal(uploaded.status,201);
  const meta=(await uploaded.json()).data;
  assert.equal(meta.durationSeconds,720);
  assert.equal(meta.size,large.length);
  assert.equal(meta.objectKey,undefined);
  const rangeUrl=url+"/v1"+(await api(video+"/ticket",{},a)).path;
  const slice=await fetch(rangeUrl,{headers:{...headers,range:"bytes=32-47"}});
  assert.equal(slice.status,206);
  assert.equal(slice.headers.get("content-length"),"16");
  assert.deepEqual(Buffer.from(await slice.arrayBuffer()),clip.subarray(32,48));
  const captions=video+"/captions";
  const track={filename:"a.srt",content:"1\n00:00:01,000 --> 00:00:02,250\nXin chào!"};
  await api(captions,track,a,403,"PATCH");
  await api(captions,{...track,content:"wrong"},x,400,"PATCH");
  await api(captions,track,x,200,"PATCH");
  assert.deepEqual(await api(captions,null,a),[{start:1,end:2.25,text:"Xin chào!"}]);
  await api(captions,null,b,404);
  await api(captions,{filename:"a.vtt",content:"WEBVTT\n\n01:00.200 --> 01:03.000\nTest"},x,200,"PATCH");
  assert.equal((await api(captions,null,a))[0].start,60.2);
  const pdf=await createMedia();
  assert.equal((await sendMedia(pdf,"%PDF-1.7\n/JavaScript\n%%EOF","application/pdf")).status,415);
  assert.equal((await sendMedia(pdf,"%PDF-1.7\n%%EOF","application/pdf")).status,201);
  const target=await course(x);
  const foreign=await course(y);
  const endpoint="lessons/"+lesson.id+"/publish";
  const input={classIds:[cls.id,target.id],expectedUpdatedAt:lesson.updatedAt,notifyStudents:false};
  const future=new Date(Date.now()+3600000).toISOString();
  await api(endpoint,input,a,403);
  await api(endpoint,input,y,404);
  await api(endpoint,{...input,classIds:[cls.id,foreign.id]},x,404);
  await api(endpoint,{...input,classIds:[cls.id,cls.id]},x,409);
  await api(endpoint,{...input,publishAt:new Date(0).toISOString()},x,409);
  assert.equal((await api("classes/"+target.id+"/lessons",null,x)).length,0);
  const published=await api(endpoint,{...input,publishAt:future},x);
  assert.equal(published.scheduled,true);
  await api(endpoint,input,x,409);
  await api("lessons/"+lesson.id,null,a,404);
  const copy=published.targets[1].lessonId;
  const copies=await api("files/lesson/"+copy+"/list",null,x);
  const movie=copies.find(file=>file.mime==="video/mp4");
  assert.ok(movie && movie.id!==meta.id);
  assert.equal(movie.captionName,"a.vtt");
  assert.equal(movie.objectKey,undefined);
  await api("files/"+movie.id+"/ticket",{},a,404);
  const updated=await api("lessons/"+lesson.id,null,x);
  await api(endpoint,{...input,classIds:[cls.id],expectedUpdatedAt:updated.updatedAt},x);
  assert.equal((await api("lessons/"+lesson.id,null,a)).id,lesson.id);
  assert.equal((await db.lesson.findUniqueOrThrow({where:{id:copy}})).notifyStudents,false);
  await api(root + "/leave", {}, a);
  await api(captions,null,a,404);
  await api(video,null,x,200,"DELETE");
  const sharedTicket=await api("files/"+movie.id+"/ticket",{},x);
  const shared=await fetch(url+"/v1"+sharedTicket.path,{headers:{authorization:"Bearer "+x,range:"bytes=32-47"}});
  assert.equal(shared.status,206);
  assert.deepEqual(Buffer.from(await shared.arrayBuffer()),clip.subarray(32,48));
  for(const entry of copies)await api("files/"+entry.id,null,x,200,"DELETE");
  await api(pdf,null,x,200,"DELETE");
  await api(library, null, a, 404);
  assert.equal((await fetch(file, { headers })).status, 404);
  await api(path, null, x, 200, "DELETE");
});

test("authenticated realtime, persisted ack and scheduled delivery once", async () => {
  const { io } = require("socket.io-client");
  const { Delivery } = require("../dist/delivery");
  const { root, x, a, b, studentId } = await joined();
  const group = await api(root + "/conversations", {}, x);
  const sockets = [x, a, b].map((token) =>
    io(url, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
    }),
  );
  try {
    const [teacher, student, other] = sockets;
    for (const socket of [teacher, student])
      assert.equal(
        await socket.timeout(4000).emitWithAck("join", group.id),
        true,
      );
    assert.equal(
      await other.timeout(4000).emitWithAck("join", group.id),
      false,
    );
    const changed = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("No socket event")), 4000);
      student.once("changed", (id) => {
        clearTimeout(timer);
        resolve(id);
      });
    });
    const payload = {
      id: group.id,
      body: { content: "Socket", clientMessageId: "socket-test" },
    };
    const result = await teacher.timeout(4000).emitWithAck("send", payload);
    assert.equal(await changed, group.id);
    assert.equal(
      (await teacher.timeout(4000).emitWithAck("send", payload)).id,
      result.id,
    );
    assert.equal(
      (await api("conversations/" + group.id + "/messages", null, a)).messages
        .length,
      1,
    );
    student.disconnect();
    await api(
      "conversations/" + group.id + "/messages",
      { content: "Missed", clientMessageId: randomUUID() },
      x,
    );
    student.connect();
    assert.equal(
      await student.timeout(4000).emitWithAck("join", group.id),
      true,
    );
    const history = await api(
      "conversations/" + group.id + "/messages",
      null,
      a,
    );
    assert.deepEqual(
      history.messages.map((m) => m.content),
      ["Socket", "Missed"],
    );
    const scheduled = await api(
      root + "/announcements",
      {
        title: "Scheduled",
        content: "Future",
        publishAt: new Date(Date.now() + 60000).toISOString(),
      },
      x,
    );
    await db.announcement.update({
      where: { id: scheduled.id },
      data: { publishAt: new Date() },
    });
    await app.get(Delivery).tick();
    await app.get(Delivery).tick();
    assert.equal(
      await db.notification.count({
        where: { event: "announcement:" + scheduled.id, userId: studentId },
      }),
      1,
    );
  } finally {
    sockets.forEach((s) => s.close());
  }
});

test("private report exports contain real rows, spreadsheet strings are inert", async () => {
  const { x, y, a, root } = await joined();
  await api(root, { name: "=1+2" }, x, 200, "PATCH");
  await api(root + "/export/pdf", null, a, 403);
  await api(root + "/export/xlsx", null, y, 404);
  await api(root + "/export/csv", null, x, 400);
  await api(root + "/export/xlsx?sections=unknown", null, x, 400);
  const subset = await fetch(url + "/v1/" + root + "/export/xlsx?sections=submissions", {
    headers: { authorization: "Bearer " + x },
  });
  assert.equal(subset.status, 200);
  const zip = await require("jszip").loadAsync(await subset.arrayBuffer());
  const column = await zip.file("xl/worksheets/sheet1.xml").async("string");
  assert.match(column, /Đã nộp/);
  assert.doesNotMatch(column, /Điểm TB|Có mặt/);
  for (const type of ["pdf", "xlsx"]) {
    const response = await fetch(url + "/v1/" + root + "/export/" + type, {
      headers: { authorization: "Bearer " + x },
    });
    assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (type === "pdf") assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
    else {
      const zip = await require("jszip").loadAsync(bytes);
      const xml = await zip.file("xl/worksheets/sheet1.xml").async("string");
      assert.match(xml, /Demo A/);
      assert.match(xml, /inlineStr.*=1\+2/);
      assert.ok(!xml.includes("<f>"));
    }
    fs.mkdirSync(".local", { recursive: true });
    fs.writeFileSync(".local/report." + type, bytes);
  }
});

test("invalid origins, rate limiting and timezone boundaries", async () => {
  await api("auth/refresh", {}, null, 403, "POST", {
    origin: "https://other.invalid",
  });
  const isolated = await createApp();
  try {
    await isolated.listen(0, "127.0.0.1");
    for (let i = 0; i < 7; i++) {
      const res = await fetch((await isolated.getUrl()) + "/v1/auth/resend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: randomUUID() + "@test.invalid" }),
      });
      assert.equal(res.status, i < 6 ? 201 : 429);
    }
  } finally {
    await isolated.close();
  }
  const { period } = require("../dist/learning");
  const t = {
    title: "Jan",
    startsAt: "2026-01-01T00:00:00+07:00",
    endsAt: "2025-12-31T17:01:00Z",
  };
  assert.equal(
    period.parse(t).startsAt.toISOString(),
    "2025-12-31T17:00:00.000Z",
  );
  assert.equal(
    period.safeParse({ ...t, endsAt: "2025-12-31T17:00:00Z" }).success,
    false,
  );
});

test("push uses generic payload, verifies receipt and deduplicates", async (t) => {
  const { Delivery } = require("../dist/delivery");
  const { a } = await actors();
  const token = "ExpoPushToken[" + randomUUID() + "]";
  await api("devices", { token }, a);
  const user = await api("users/me", { push: true }, a, 200, "PATCH");
  const notice = await db.notification.create({
    data: {
      userId: user.id,
      title: "Sensitive 8/10",
      path: "/notifications",
      event: randomUUID(),
    },
  });
  const service = app.get(Delivery);
  let sends = 0,
    receipts = 0;
  const mock = t.mock.method(globalThis, "fetch", async (endpoint, options) => {
    if (endpoint.endsWith("/send")) {
      sends++;
      assert.ok(!options.body.includes("Sensitive"));
      assert.equal(JSON.parse(options.body)[0].to, token);
      return Response.json({ data: [{ status: "ok", id: "receipt" }] });
    }
    receipts++;
    return Response.json({ data: { receipt: { status: "ok" } } });
  });
  try {
    await service.push();
    await service.push();
    const where = { notificationId: notice.id, token };
    assert.equal(
      await db.delivery.count({ where: { ...where, state: "receipt" } }),
      1,
    );
    await db.delivery.updateMany({ where, data: { nextAt: new Date() } });
    await service.push();
    assert.equal(
      await db.delivery.count({ where: { ...where, state: "done" } }),
      1,
    );
    assert.deepEqual([sends, receipts], [1, 1]);
  } finally {
    mock.mock.restore();
    await api("users/me", { push: false }, a, 200, "PATCH");
    await db.device.deleteMany({ where: { token } });
  }
});
