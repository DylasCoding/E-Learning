import "dotenv/config";
import { Db, hash, config } from "./core";
const db = new Db();
async function seed() {
  const cfg = config(),
    password = process.env.SEED_PASSWORD;
  if (
    cfg.NODE_ENV === "production" ||
    !/^\/nethoc_(test|dev)$/.test(new URL(cfg.DATABASE_URL).pathname) ||
    !password ||
    password.length < 12
  )
    throw Error("Local dev/test database and SEED_PASSWORD required");
  const passwordHash = await hash(password);
  const school = await db.school.upsert({
    where: { name: "Demo School" },
    create: { name: "Demo School" },
    update: {},
  });
  for (const name of ["a", "b", "x", "y"]) {
    const email = name + "@test.invalid";
    await db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        role: name < "x" ? "student" : "lecturer",
        passwordHash,
        fullName: "Demo " + name.toUpperCase(),
        verified: true,
        schoolId: school.id,
      },
    });
  }
  for (const code of ["DEMO2026", "PAST2026", "TEAM2026"]) {
    await db.class.upsert({
      where: { code },
      update: {},
      create: {
        name: code,
        subject: "Design",
        semester: "2026",
        code,
        archived: code === "PAST2026",
        lecturer: {
          connect: {
            email: code === "TEAM2026" ? "y@test.invalid" : "x@test.invalid",
          },
        },
        enrollments: {
          create: {
            student: {
              connect: {
                email:
                  code === "TEAM2026" ? "b@test.invalid" : "a@test.invalid",
              },
            },
            status: "active",
          },
        },
      },
    });
  }
}
seed().finally(() => db.$disconnect());
