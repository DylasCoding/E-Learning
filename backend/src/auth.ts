import {
  Controller,
  Query,
  Post,
  Get,
  Patch,
  Req,
  Res,
  Body,
  UnauthorizedException,
  Injectable,
  ExecutionContext,
  createParamDecorator,
  SetMetadata,
  ServiceUnavailableException,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { classCode, joinClass } from "./enrollment";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { User, Purpose } from "@prisma/client";
import { z } from "zod";
import { resolve } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createTransport } from "nodemailer";
import {
  Db,
  Actor,
  config,
  parse,
  page,
  name,
  id,
  secret,
  hash,
  matches,
  digest,
  check,
  Tx,
} from "./core";

export const Public = () => SetMetadata("public", true);
export const Me = createParamDecorator(
  (_, ctx) => ctx.switchToHttp().getRequest().user,
);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const password = z.string().min(12).max(128);
const token = z.string().regex(/^[0-9a-f]{64}$/);
const login = z.strictObject({ email, password });
const profile = z.strictObject({
  fullName: name.optional(),
  schoolId: id.optional(),
  schoolRequest: name.optional(),
  schoolCity: name.optional(),
  schoolLevel: name.optional(),
  classCode: classCode.optional(),
  birthDate: z.iso
    .date()
    .refine(
      (value) =>
        value >= "0001-01-01" &&
        value <= new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10),
    )
    .nullable()
    .optional(),
  academicYear: z.number().int().min(1).max(4).nullable().optional(),
  studentCode: z.union([name, z.literal("")]).optional(),
  department: z.union([name, z.literal("")]).optional(),
  phone: z
    .string()
    .regex(/^(?:[+0-9 ()-]{7,25})?$/)
    .optional(),
  push: z.boolean().optional(),
});
const jwt = () =>
  new JwtService({
    secret: config().JWT_SECRET,
    signOptions: { expiresIn: "10m", algorithm: "HS256" },
    verifyOptions: { algorithms: ["HS256"] },
  });
function safe(u: User & { school?: { name: string } | null }) {
  const {
    id,
    email,
    role,
    fullName,
    studentCode,
    birthDate,
    academicYear,
    department,
    phone,
    createdAt,
    push,
    schoolId,
    schoolRequest,
    schoolCity,
    schoolLevel,
  } = u;
  return {
    id,
    email,
    role,
    fullName,
    studentCode,
    birthDate,
    academicYear,
    department,
    phone,
    createdAt,
    push,
    schoolId,
    schoolRequest,
    schoolCity,
    schoolLevel,
    school: u.school?.name,
  };
}
@Injectable()
export class Access {
  constructor(
    private db: Db,
    private reflector: Reflector,
  ) {}
  async identify(raw: string): Promise<Actor> {
    let sid: string;
    try {
      sid = jwt().verify(raw).sid;
      if (!sid) throw Error();
    } catch {
      throw new UnauthorizedException();
    }
    const s = await this.db.session.findUnique({
      where: { id: sid },
      include: { user: true },
    });
    if (!s || s.revoked || s.expires <= new Date() || !s.user.verified)
      throw new UnauthorizedException();
    return { id: s.userId, role: s.user.role, sessionId: s.id };
  }
  async canActivate(ctx: ExecutionContext) {
    if (
      this.reflector.getAllAndOverride("public", [
        ctx.getHandler(),
        ctx.getClass(),
      ])
    )
      return true;
    const req = ctx.switchToHttp().getRequest();
    req.user = await this.identify(
      req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? "",
    );
    return true;
  }
}
const cookie = "nh_refresh";
const options = () => ({
  path: "/v1/auth",
  httpOnly: true,
  secure: config().NODE_ENV === "production",
  sameSite: "strict" as const,
});
function readToken(req: Request, body: unknown) {
  if (req.headers.origin) {
    parse(z.strictObject({}), body ?? {});
    return req.headers.cookie
      ?.split(/; */)
      .find((v) => v.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
  }
  return parse(z.strictObject({ refreshToken: token }), body).refreshToken;
}
async function issue(tx: Tx, userId: string, family: string) {
  const raw = secret(),
    expires = new Date(Date.now() + 14 * 86400000);
  const s = await tx.session.create({
    data: { userId, family, digest: digest(raw), expires },
    include: { user: { include: { school: true } } },
  });
  return {
    user: safe(s.user),
    accessToken: jwt().sign({ sid: s.id, sub: userId }),
    refreshToken: raw,
    expires,
  };
}
function deliver(
  req: Request,
  res: Response,
  result: Awaited<ReturnType<typeof issue>>,
) {
  const { user, accessToken, refreshToken, expires } = result;
  if (req.headers.origin)
    res.cookie(cookie, refreshToken, { ...options(), expires });
  return {
    user,
    tokens: req.headers.origin
      ? { accessToken }
      : { accessToken, refreshToken },
  };
}
@Controller()
export class AuthController {
  constructor(private db: Db) {}
  private async mail(user: User, purpose: Purpose) {
    const raw = secret(),
      cfg = config();
    await this.db.challenge.create({
      data: {
        digest: digest(raw),
        userId: user.id,
        purpose,
        expires: new Date(Date.now() + 1800000),
      },
    });
    const link =
      cfg.WEB_ORIGIN + "/verify-email?purpose=" + purpose + "&token=" + raw;
    const message = {
      to: user.email,
      subject:
        purpose === "verify" ? "Xác thực Nét Học" : "Đặt lại mật khẩu Nét Học",
      text: link,
    };
    try {
      if (
        cfg.NODE_ENV === "test" ||
        (!process.env.SMTP_URL && cfg.NODE_ENV === "development")
      ) {
        const dir = resolve(__dirname, "../.local/mail");
        await mkdir(dir, { recursive: true });
        await writeFile(
          resolve(dir, digest(user.email) + ".json"),
          JSON.stringify(message),
          { mode: 0o600 },
        );
      } else
        await createTransport(process.env.SMTP_URL!).sendMail({
          ...message,
          from: process.env.MAIL_FROM,
        });
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  @Public()
  @Throttle({ default: { limit: 6, ttl: 60000 } })
  @Post("auth/register")
  async register(@Body() body: unknown) {
    const input = parse(login.extend({ fullName: name }), body);
    const u = await this.db.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash: await hash(input.password),
      },
    });
    await this.mail(u, "verify");
    return { verificationRequired: true };
  }
  @Public()
  @Throttle({ default: { limit: 6, ttl: 60000 } })
  @Post(["auth/resend", "auth/forgot-password"])
  async request(@Req() req: Request, @Body() body: unknown) {
    const where = parse(z.strictObject({ email }), body);
    const user = await this.db.user.findUnique({ where });
    const reset = req.path.endsWith("forgot-password");
    if (user && user.verified === reset)
      await this.mail(user, reset ? "reset" : "verify").catch(() =>
        console.error("mail_delivery_failed"),
      );
    return { accepted: true };
  }
  @Public()
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  @Post(["auth/verify-email", "auth/reset-password"])
  async redeem(@Req() req: Request, @Body() body: unknown) {
    const reset = req.path.endsWith("reset-password");
    const input = parse(
      z.strictObject({
        token,
        password: reset ? password : z.never().optional(),
      }),
      body,
    );
    const passwordHash = input.password
      ? await hash(input.password)
      : undefined;
    const purpose = reset ? "reset" : "verify";
    await this.db.$transaction(async (tx) => {
      const item = await tx.challenge.findUnique({
        where: { digest: digest(input.token) },
      });
      if (!item || item.purpose !== purpose || item.expires <= new Date())
        throw new UnauthorizedException();
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${item.userId} FOR UPDATE`;
      check(
        (await tx.challenge.deleteMany({ where: { digest: item.digest } }))
          .count,
      );
      await tx.challenge.deleteMany({
        where: { userId: item.userId, purpose },
      });
      await tx.user.update({
        where: { id: item.userId },
        data: { verified: true, passwordHash },
      });
      if (reset) {
        await tx.device.deleteMany({ where: { userId: item.userId } });
        await tx.session.updateMany({
          where: { userId: item.userId },
          data: { revoked: new Date() },
        });
      }
    });
    return { ok: true };
  }
  @Public()
  @Throttle({ default: { limit: 25, ttl: 60000 } })
  @Post("auth/login")
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const input = parse(login, body);
    const user = await this.db.user.findUnique({
      where: { email: input.email },
    });
    const valid = await matches(
      input.password,
      user?.passwordHash ?? "0".repeat(64) + ":" + "0".repeat(128),
    );
    if (!valid || !user)
      throw new UnauthorizedException("Email hoặc mật khẩu không chính xác.");
    if (!user.verified)
      throw new ForbiddenException("Vui lòng xác thực email.");
    const result = await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${user.id} FOR UPDATE`;
      if (
        !(await tx.user.count({
          where: { id: user.id, passwordHash: user.passwordHash },
        }))
      )
        throw new UnauthorizedException();
      return issue(tx, user.id, randomUUID());
    });
    return deliver(req, res, result);
  }
  @Public()
  @Post(["auth/refresh", "auth/logout"])
  async rotate(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const raw = readToken(req, body);
    const logout = req.path.endsWith("logout");
    if (logout && req.headers.origin) res.clearCookie(cookie, options());
    const result =
      raw &&
      (await this.db.$transaction(async (tx) => {
        const s = await tx.session.findUnique({
          where: { digest: digest(raw) },
        });
        if (!s) return null;
        await tx.$queryRaw`SELECT id FROM "User" WHERE id=${s.userId} FOR UPDATE`;
        const changed = await tx.session.updateMany({
          where: { id: s.id, revoked: null, expires: { gt: new Date() } },
          data: { revoked: new Date() },
        });
        if (logout || !changed.count) {
          await tx.device.deleteMany({
            where: { userId: s.userId, family: s.family },
          });
          await tx.session.updateMany({
            where: { family: s.family, revoked: null },
            data: { revoked: new Date() },
          });
          return null;
        }
        return issue(tx, s.userId, s.family);
      }));
    if (logout) return { ok: true };
    if (!result) throw new UnauthorizedException();
    return deliver(req, res, result);
  }
  @Get("auth/me") async current(@Me() u: Actor) {
    return safe(
      await this.db.user.findUniqueOrThrow({
        where: { id: u.id },
        include: { school: true },
      }),
    );
  }
  @Get("schools") schools(@Query() query: unknown) {
    const { search, city, level, skip, take } = parse(
      z.strictObject({
        ...page,
        take: page.take.default(100),
        search: name.optional(),
        city: name.optional(),
        level: name.optional(),
      }),
      query,
    );
    const terms = search ? [search] : [];
    if (search && /^đại học( |$)/i.test(search))
      terms.push(search.replace(/^đại học/i, "ĐH"));
    return this.db.school.findMany({
      where: {
        city,
        level,
        OR: terms.length
          ? terms.map((contains) => ({
              name: { contains, mode: "insensitive" as const },
            }))
          : undefined,
      },
      orderBy: { name: "asc" },
      skip,
      take,
    });
  }
  @Get("schools/filters") async filters() {
    const [cities, levels] = await Promise.all([
      this.db.school.findMany({
        distinct: ["city"],
        select: { city: true },
        where: { city: { not: null } },
        orderBy: { city: "asc" },
      }),
      this.db.school.findMany({
        distinct: ["level"],
        select: { level: true },
        where: { level: { not: null } },
        orderBy: { level: "asc" },
      }),
    ]);
    return {
      cities: cities.map((c) => c.city),
      levels: levels.map((l) => l.level),
    };
  }
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @Patch("users/me")
  async update(@Me() u: Actor, @Body() body: unknown) {
    const input = parse(
      profile.refine(
        (p) =>
          !(p.schoolId && p.schoolRequest) &&
          (!(p.schoolCity || p.schoolLevel) || !!p.schoolRequest),
      ),
      body,
    );
    const { classCode: code, birthDate, ...fields } = input;
    if (
      u.role !== "student" &&
      (code || birthDate !== undefined || fields.academicYear !== undefined)
    )
      throw new ForbiddenException();
    const data = {
      ...fields,
      birthDate: birthDate ? new Date(birthDate) : birthDate,
      ...(input.schoolId
        ? { schoolRequest: null, schoolCity: null, schoolLevel: null }
        : input.schoolRequest
          ? {
              schoolId: null,
              schoolCity: input.schoolCity ?? null,
              schoolLevel: input.schoolLevel ?? null,
            }
          : {}),
    };
    return this.db.$transaction(async (tx) => {
      if (code) await joinClass(tx, u.id, code);
      return safe(
        await tx.user.update({
          where: { id: u.id },
          data,
          include: { school: true },
        }),
      );
    });
  }
  @Post("auth/change-password") async change(
    @Me() u: Actor,
    @Body() body: unknown,
  ) {
    const input = parse(z.strictObject({ current: password, password }), body);
    const user = await this.db.user.findUniqueOrThrow({ where: { id: u.id } });
    if (!(await matches(input.current, user.passwordHash)))
      throw new UnauthorizedException();
    const passwordHash = await hash(input.password);
    await this.db.$transaction(async (tx) => {
      check(
        (
          await tx.user.updateMany({
            where: { id: u.id, passwordHash: user.passwordHash },
            data: { passwordHash },
          })
        ).count,
      );
      await tx.challenge.deleteMany({ where: { userId: u.id } });
      await tx.device.deleteMany({ where: { userId: u.id } });
      await tx.session.updateMany({
        where: { userId: u.id },
        data: { revoked: new Date() },
      });
    });
    return { ok: true };
  }
}
