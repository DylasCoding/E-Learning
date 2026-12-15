# Nét Học · implementation record

Baseline 3d61beb, main, 2026-12-15 Asia/Ho_Chi_Minh. Local branch codex/nethoc-fullstack. FULLSTACK_PLAN.md absent from history. The untracked NETHOC_IMPLEMENTATION_PLAN.md matches that commit and supplies P9–13. CONTEXT paths and passing claims describe the previous workstation only.

## P9.1 · baseline
Node 22.23.1, npm 10.9.8, Expo 58, npm ci --no-audit --no-fund exit 0 (889 packages, deprecated ESLint 9 warning). Docker Desktop engine unavailable, local PostgreSQL 18 binaries available. See COVERAGE and TEST_PLAN. No existing test or backend. Review found permissive auth, unguarded layouts, global enrollments and grades, discarded essay bodies, static quiz and attendance, and separate lecturer IDs.
Verified 107 tracked TSX routes including explore. npm run lint, npx --yes expo-doctor (20/20), npx expo export --platform web and npm test (1) exit 0. Initial npx tsc --noEmit exit 1 on three CSS imports. Explicit reference to expo/types/global fixes cold checkout, repeat exit 0. Metro color and Node module format warnings only. P9.1 done. Next P9.2.

## P9.2 · prototype checks
Fixed mock password/token matching and session reconciliation, layout guards, assignment payload and counts, selected submission mapping, selected active UX roster and local date/time checks, fixture attendance shared with student October view, quiz variants and once-only finalization. Demo views isolated on student switch. No persistent mock backend. Existing lecturer roster/quiz fixtures remain demo-only, not authoritative or complete for new mock users. npm test initially failed on fixture syntax, corrected. Repeat npm test (4/4), npx tsc --noEmit and npx expo lint --fix exit 0. Visual/device exercise pending. Next P9.3.

## P9.3 · architecture
See ADR 001, DOMAIN_MODEL and API_CONTRACT. Auth login pilot uses TanStack mutation through existing service. Demo is development opt-in, role switch hidden in real mode. npm test 4/4, npx tsc --noEmit, npm run lint and npx expo export --platform web exit 0. Import-order warning corrected by npx expo lint --fix. Next P10.1. Real UI pending API integration.

## P10.1 · foundation
NestJS 11, Prisma 6.19, PostgreSQL 18. Separate ignored local .env and .env.test on loopback port 55649, random credentials, disposable cluster in backend/.local/pg. With .env.test exported, npx prisma format, generate, migrate diff --from-empty and npm run migrate applied 001_foundation. Reviewed uniqueness/FKs. Backend npm run build, npm run lint, npm run seed twice and npm test exit 0 (2 tests, hash, health, Swagger and seeded users). Docker compose not exercised yet. Next P10.2.

## P10.2 · session and lifecycle
Scrypt, JWT with live checks, rotating hashed credentials and replay revocation. Verification and reset outbox, SMTP config, self-service profile with approved school or manual request. Web HttpOnly cookie, native SecureStore, single-flight refresh and real-mode hydration. Backend npm test 5/5 including role, reset, replay and cookie checks. Fixed unused helper found by lint with provisioned-role tests. Backend lint/build exit 0. Root npm test 4/4, typecheck and lint exit 0. Chrome on exported SPA restored both identities, review revealed student /profile reload redirected home via colliding route groups. Strengthened assertion and added group-aware redirects. SMTP delivery and native secure storage remain unverified externally.

Repeat EXPO_PUBLIC_API_URL=http://localhost:3049/v1 npx expo export --platform web and node scripts/web-smoke.cjs exit 0, Chrome restored both on /profile. Next P10.3.

## P10.3 · verifying G1
Scoped classes, active counts, roster, pending and invite decisions, settings, archive, student leave, home and class UI. All six backend tests and backend lint pass, including parallel joins and denied roster/decisions, archive rejection, and revoked access. Test users isolated from local dev database. UI uses existing navigation, tab bar and shared primitives with simpler data-driven class forms. Recheck export and scripts/web-smoke.cjs before P11.

G1 passed. npm test (4/4), npx tsc --noEmit, npm run lint (duplicate import fixed with npx expo lint --fix), web export and node scripts/web-smoke.cjs exit 0. Independent lecturer and student sessions created a class, requested, approved, opened and reloaded it. Backend folder excluded from Metro. Next P11.1.

## P11.1–2 · board and learning
Migration 002_content. Owner publication, pinned board and comments, chapter/lesson publishing, availability, private timestamped notes and completion. Immediate notifications written in transaction. Tests include denied direct access, draft and future visibility, isolation and archive. Backend npm test 7/7 and lint pass. Root npm test 4/4, tsc, Expo lint, web export exit 0. Chrome completed the lesson but the original text assertion matched both status and button. Target the button specifically on rerun. Remaining native media and file library under P12. Home preview currently shows the newest class board.

Chrome repeat passed, including board visibility and learning completion. Next P11.3–4.

## P11.3–4 · assessment verification
Migration 003_assessments. Versioned essay attempts, unique retry keys, target validation, draft grade revisions and explicit release, bank, three question types, snapshots, partial answers and server scoring/expiry. API test initially caught whitespace loss on resume. Fixed by preserving input and normalizing only at scoring. Release additionally withholds keys until no more retries or past due. Added atomic optional final answer payload plus duplicate check. Backend build/lint/tests 9/9 passed. Chrome found the minute-precision form wasn't emitting seconds required by the API. Corrected offset serialization, rerunning. P11.6 independent schema in parallel with web check.

Root tsc, Expo lint, tests, export and Chrome passed after date fix, including published feedback after reload. Windows locked the Prisma DLL during Chrome smoke. Sequence generation after browser exit. P11.5–6 next.

## P11.5–7 · cross-module checks
Prisma 004 and 005 applied to nethoc_test. HTTP suite (11/11), backend lint and build exit 0. Covers atomic attendance, leave conflicts, report fixture 1/2 and 4/10, private messaging and group restrictions, cursor updates, vote uniqueness, acceptance, calendars, notifications, departed users. Added service-backed screens, profile/settings, guarded example and mock-only onboarding. Online users register as students and complete details in Edit Profile. No external support or deletion provider. Corrected mutation typing and impure calendar render found by tsc/lint. Repeat frontend tests (4), tsc and lint pass. Real screens share existing design primitives, but specialized mock forms are consolidated and Figma parity remains unverified.

G2 browser journey passed after scoping the class locator to active tabs, node scripts/web-smoke.cjs exit 0. Two Chrome contexts verified class approval, announcement, lesson completion, essay, quiz waiting then 10/10, attendance, leave approval and excused mark, 9.00 report, Q&A, calendar, group chat, notifications. Not exhaustive UI parity. Next P12.1.

## P12.1 · private bytes
Migration 006_media, local private directory or private S3 bucket. Bounded multipart through Nest replaces direct presigned PUT to inspect bytes before finalization. Idempotent intent, status and restricted metadata. Signed five-minute read links, session and resource recheck, ranges. Files associated after resource creation. Local API suite 12/12 including real PNG bytes, bad format, retry, range, revocation and tamper checks. Backend lint/build, Expo Doctor 20/20, export, root tests 4/4 and tsc exit 0. Fixed lint error from reading a ref during render, repeat lint clean. Production requires private bucket, provider scan/quarantine policy and live credentials. Browser upload pending.

Browser file chooser uploaded assets/images/favicon.png through real multipart, student fetched signed media HTTP 200. Full G2 still passed. Corrected storage path to backend/.local regardless of API caller directory. P12.2 implements SDK 58 camera picker/QR, video controls, resume and native download/share, web PDF iframe, seven-day private offline manifests with access recheck. Physical devices, fullscreen, airplane mode and provider validation outstanding.

P12.2–3. tsc, Expo lint, web export passed for offline and QR components. Socket.IO authorized room invalidation, persisted sends and clientMessageId retry, scheduled jobs for announcements, lessons, expired attempts, attachment cleanup, device registration and guarded push delivery/receipt processing. Backend npm test 13/13 including three sockets and double scheduler runs, lint passed. Push needs configured EAS IDs, APNs/FCM, Expo push access token and supported device. Do not infer provider acceptance from socket tests.

## P12.4 · reports and G3
Authorized direct XLSX/PDF responses use the report service and in-memory buffers for small classes. No stored public export links. Backend npm test 14/14, build and lint passed. pypdf and openpyxl reopened both outputs, checked Vietnamese title, student name and an Excel formula-like class name stored as text. EXPO_PUBLIC_API_URL=http://localhost:3049/v1 npx expo export --platform web and node scripts/web-smoke.cjs passed including Excel download. npx expo export --platform android --platform ios --output-dir dist-native --max-workers 3 emitted both Hermes bundles. G3 remains blocked for device playback, permissions, downloads, push and external providers. Production UI uses consolidated forms. Route and QA reconciliation continues in P13. Initial npm audit --audit-level=high exited 0 with eight moderate root findings and 1 with five high backend findings. Resolve before release packaging.
