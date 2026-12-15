# Nét Học

The Expo 58 app serves students and lecturers. The NestJS API in [backend](backend) uses PostgreSQL, Prisma migrations, Socket.IO and private file storage. Start with [progress and release status](docs/PROGRESS.md). This branch is for local evaluation. No hosted service is provisioned.

## Local setup

Use Node 22.23.1 and npm 10, PostgreSQL 18 or Docker Desktop, and Chrome for the browser test. Run commands from the repository root unless a block changes directory. Both npm lockfiles are required.

```sh
npm ci
npm --prefix backend ci
```

On a fresh machine, set POSTGRES_PASSWORD in your shell to a random, URL-safe local password. Start Compose and create the separate test database once.

```sh
docker compose up -d --wait db
docker compose exec db createdb -U nethoc nethoc_test
```

Compose binds PostgreSQL to 127.0.0.1 port 5438. If using your own instance, create databases nethoc_dev and nethoc_test with a dedicated local owner and substitute its port. The two networks default to 10.243.91.16/28 for development and 10.243.91.0/28 for packaged QA. Set NETHOC_DEV_SUBNET or NETHOC_QA_SUBNET if they overlap existing networks.

Copy [backend/.env.example](backend/.env.example) into backend/.env and backend/.env.test only if those files do not exist. Set DATABASE_URL separately for nethoc_dev and nethoc_test. Use a distinct random JWT_SECRET and SEED_PASSWORD per environment. Generate each with `node -p "require('crypto').randomBytes(32).toString('hex')"`. Keep WEB_ORIGIN=http://localhost:8081 without a trailing slash. Do not export development database variables globally because the test process honors environment variables first.

```sh
cd backend
npx prisma generate
npm run migrate
npm run build
npm run seed
npm run setup:test
npm start
```

In a second terminal run `npm run web` from the root. Open [localhost](http://localhost:8081) in two browser profiles. Use x@test.invalid or y@test.invalid as lecturers and a@test.invalid or b@test.invalid as students. Their passwords come from the initial local seed. Re-seeding leaves existing passwords unchanged. These identities are for disposable data only. Public registration creates students. Read the verification link from backend/.local/mail in local development with SMTP unset.

Development defaults to http://localhost:3049/v1. To change the API, set EXPO_PUBLIC_API_URL including /v1 before starting Expo or exporting the SPA. Release exports require this value. Only development with EXPO_PUBLIC_USE_MOCK_API=true selects fixture screens. No network error switches the app to demo mode.

For a phone, use a reachable HTTPS API and an installed internal build, then use `npx expo start` for development with a compatible development client. A phone's localhost points to the phone. See [native build and release prerequisites](docs/RUNBOOK.md). Native signing and external integrations remain unverified.

## Run checks

Stop existing servers on ports 3049 and 8081 before the browser test. The commands below assume the test environment is configured as above.

```sh
node scripts/check-secrets.cjs
npx tsc --noEmit
npm run lint
npm test
npx expo-doctor
npm audit --audit-level=high
npm --prefix backend run setup:test
npm --prefix backend run lint
npm --prefix backend test
npm --prefix backend audit --audit-level=high
npm --prefix backend run openapi
```

Set EXPO_PUBLIC_API_URL to http://localhost:3049/v1 in the current shell. On PowerShell use `$env:EXPO_PUBLIC_API_URL='http://localhost:3049/v1'`.

```sh
npx expo export --platform web
node scripts/web-smoke.cjs
npx expo export --platform android --platform ios --output-dir dist-native --max-workers 3
```

The browser runner starts temporary loopback servers and writes synthetic records. The API suite uses real PostgreSQL with a local outbox, local files and a stub push provider. Avoid running both suites against the same database concurrently.

## Project references

- [Architecture](docs/ARCHITECTURE.md), [stack decision](docs/adr/001-stack.md) and [domain rules](docs/DOMAIN_MODEL.md)
- [HTTP contract](docs/API_CONTRACT.md), [OpenAPI inventory](docs/openapi.json) and [interactive development docs](http://localhost:3049/docs)
- [Phase index](docs/FULLSTACK_PLAN.md), [route coverage](docs/COVERAGE.md), [acceptance matrix](docs/TEST_PLAN.md) and [runbook](docs/RUNBOOK.md)
