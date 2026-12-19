import "dotenv/config";
import { Invitations } from "./invitations";
import { Exports } from "./exports";
import { Devices, Delivery } from "./delivery";
import { Files } from "./files";
import { Community, Chat } from "./community";
import { Learning } from "./learning";
import { Assessments } from "./assessments";
import { Content } from "./content";
import { Classes } from "./classes";
import {
  ArgumentsHost,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  HttpException,
  Module,
  ServiceUnavailableException,
} from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Prisma } from "@prisma/client";
import { Request, Response, NextFunction } from "express";
import { map } from "rxjs";
import { randomUUID } from "node:crypto";
import helmet from "helmet";
import { config, Db } from "./core";

import { Access, AuthController, Public } from "./auth";
@Public()
@Controller("health")
class Health {
  constructor(private db: Db) {}
  @Get("live") live() {
    return { live: true };
  }
  @Get("ready") async ready() {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return { ready: true };
    } catch {
      throw new ServiceUnavailableException();
    }
  }
}
@Catch()
class Errors implements ExceptionFilter {
  catch(e: unknown, ctx: ArgumentsHost) {
    const dbCode =
      e instanceof Prisma.PrismaClientKnownRequestError ? e.code : "";
    const status =
      e instanceof HttpException
        ? e.getStatus()
        : dbCode === "P2025"
          ? 404
          : ["P2002", "P2003", "P2034"].includes(dbCode)
            ? 409
            : 500;
    const codes: Record<number, string> = {
      400: "INVALID_INPUT",
      401: "UNAUTHORIZED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      409: "CONFLICT",
      429: "RATE_LIMIT",
    };
    const message =
      status < 500 && e instanceof HttpException && status !== 404
        ? e.message
        : status === 409
          ? "Dữ liệu đã thay đổi"
          : status === 404
            ? "Không tìm thấy"
            : "Dịch vụ tạm thời gián đoạn";
    ctx
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({ success: false, code: codes[status] ?? "ERROR", message });
  }
}
@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 240 }])],
  controllers: [
    Exports,
    Invitations,
    Health,
    Devices,
    Files,
    Community,
    Learning,
    Assessments,
    Content,
    Classes,
    AuthController,
  ],
  providers: [
    Chat,
    Delivery,
    Db,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    Access,
    { provide: APP_GUARD, useExisting: Access },
  ],
})
class AppModule {}
export async function createApp() {
  const cfg = config();
  if (
    cfg.NODE_ENV === "production" &&
    (!cfg.WEB_ORIGIN.startsWith("https://") ||
      !process.env.S3_BUCKET ||
      !process.env.SMTP_URL ||
      !process.env.MAIL_FROM)
  )
    throw Error(
      "Production needs TLS, private storage and email configuration",
    );
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn"],
  });
  if (process.env.TRUST_PROXY)
    app
      .getHttpAdapter()
      .getInstance()
      .set("trust proxy", process.env.TRUST_PROXY);
  app.use(helmet());
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = randomUUID(),
      start = Date.now();
    res.setHeader("X-Request-Id", requestId);
    res.setHeader("Cache-Control", "no-store");
    res.on("finish", () => {
      if (cfg.NODE_ENV !== "test")
        console.info(
          JSON.stringify({
            requestId,
            method: req.method,
            route: req.route?.path,
            status: res.statusCode,
            ms: Date.now() - start,
          }),
        );
    });
    if (req.headers.origin && req.headers.origin !== cfg.WEB_ORIGIN) {
      res
        .status(403)
        .json({ code: "ORIGIN", success: false, message: "Origin denied" });
      return;
    }
    next();
  });
  app.enableCors({ origin: cfg.WEB_ORIGIN, credentials: true });
  app.setGlobalPrefix("v1", { exclude: ["health/live", "health/ready"] });
  app.useGlobalFilters(new Errors());
  app.useGlobalInterceptors({
    intercept: (_, next) =>
      next.handle().pipe(map((data) => ({ success: true, data }))),
  });
  if (cfg.NODE_ENV !== "production")
    SwaggerModule.setup(
      "docs",
      app,
      SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle("Nét Học")
          .setVersion("1")
          .addBearerAuth()
          .build(),
      ),
    );
  app.get(Delivery).start(app);
  return app;
}
if (require.main === module)
  createApp().then((app) => app.listen(config().PORT));
