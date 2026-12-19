# Nét Học API

NestJS + Prisma + PostgreSQL. Endpoint gốc `http://localhost:3049/v1`, tài liệu Swagger ở `http://localhost:3049/docs`. Hợp đồng HTTP xem [docs/API_CONTRACT.md](../docs/API_CONTRACT.md) và [docs/openapi.json](../docs/openapi.json).

## Cài đặt lần đầu

1. Node 22 và PostgreSQL 18 (cài trên máy hoặc `docker compose up -d --wait db` ở thư mục gốc, cổng 5438).
2. Tạo user và 2 database `nethoc_dev`, `nethoc_test` do user đó sở hữu.
3. Copy `.env.example` thành `.env` và `.env.test`. Điền `DATABASE_URL` trỏ tới `nethoc_dev` / `nethoc_test`, `JWT_SECRET` và `SEED_PASSWORD` (≥ 12 ký tự) ngẫu nhiên:
   `node -p "require('crypto').randomBytes(32).toString('hex')"`

```sh
cd backend
npm ci
npx prisma generate
npm run migrate      # áp migration vào nethoc_dev
npm run build
npm run seed         # tài khoản a@, b@ (sinh viên), x@, y@ (giảng viên) @test.invalid, mật khẩu = SEED_PASSWORD
npm run mock         # dữ liệu mẫu đầy đủ; thêm `-- --reset` để tạo lại
npm start
```

Tài khoản do `npm run mock` tạo dùng mật khẩu `SinhVien@2026`. Khi chưa cấu hình SMTP, email xác minh được ghi vào `backend/.local/mail`.

## Kiểm tra

```sh
npm run setup:test   # migrate + seed nethoc_test
npm run lint
npm test
```
