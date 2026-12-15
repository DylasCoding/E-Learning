# Operating Nét Học

## Rehearse locally

Follow the README through the web export. Stop standalone app servers first. Use a unique Compose project name. In the same shell set JWT_SECRET, SEED_PASSWORD and POSTGRES_PASSWORD to fresh random 32-byte hex values. Set WEB_ORIGIN=http://localhost:8081, NETHOC_LOCAL_CONTAINERS=1 and DATABASE_URL=postgresql://localhost/nethoc_test for the local browser guard. The Compose file supplies its own internal connection string.

```sh
docker build --target migration -t nethoc-migration:qa backend
docker build -t nethoc-api:qa backend
docker compose -p nethoc-local-qa -f deploy/compose.qa.yml up --no-build -d --wait
node scripts/web-smoke.cjs
docker compose -p nethoc-local-qa -f deploy/compose.qa.yml restart api
```

Check [readiness](http://localhost:3049/health/ready) and repeat login. The test database uses tmpfs and disappears when the database container stops. Only for that disposable project, run `docker compose -p nethoc-local-qa -f deploy/compose.qa.yml down` afterwards. Close the temporary shell. The Compose service uses test mode with a local outbox, private files, no provider dispatch and manual scheduler tests. Never use this environment for persistent data.

## Hosted staging checklist

1. Obtain an approved staging domain, hosting target and isolated PostgreSQL database. Use encrypted database connections and separate migration and application credentials. Restrict access to the internal API, database and bucket. Keep secrets in the host secret manager. Use synthetic schools and verified student and lecturer accounts. Provision lecturers through a trusted operator. Never run the demo seed against a hosted production database.
2. Build both Docker targets from the same immutable commit and record their digests. Run the migration target once with the release database credential. It executes `prisma migrate deploy`. Review the SQL first and confirm backup completion. Check `_prisma_migrations` for failed migrations. Never use migrate reset or db push for a release.
3. Run one runtime replica with NODE_ENV=production, PORT=3049, DATABASE_URL, JWT_SECRET (at least 32 random bytes), WEB_ORIGIN, SMTP_URL, MAIL_FROM, S3_BUCKET and AWS_REGION. Use a service role restricted to get/put/delete for the private bucket and S3_ENDPOINT only for a compatible service. Require authenticated TLS mail. Test delivery to controlled inboxes, verification and reset links. Configure EXPO_PUSH_ACCESS_TOKEN only after enabling Expo push security. Keep access logs free of cookies, query strings, authorization, mail bodies and upload bytes.
4. Terminate HTTPS at the trusted ingress. Serve web and API on the same site, for example app and api subdomains, with WEB_ORIGIN set to the exact web origin. Forward the real Origin and WebSocket upgrades on /socket.io/. Overwrite forwarded headers. Only set TRUST_PROXY to known ingress CIDRs and restrict direct traffic to those proxies. Enforce edge rate and concurrent upload limits, a 33 MiB multipart request cap and timeouts. Nest caps the file at 32 MiB and throttles auth routes separately. Rotate a leaked JWT signing key and revoke the affected sessions and device registrations.
5. Enable private bucket encryption, public-access blocking, versioning, backups and quarantine scanning. The built-in format checks do not detect arbitrary malware. Before allowing untrusted uploads in production, enforce a fail-closed scanning gateway or quarantine policy that blocks all reads until cleared. Exercise clean, infected and scanner-unavailable cases. Verify byte ranges, signed expiry and revocation. Scheduled cleanup covers unfinished intents after an hour. Reconcile bucket keys with Attachment rows before any deletion.
6. Set EXPO_PUBLIC_API_URL to the staging HTTPS /v1 endpoint. Export web with mocks off and mount dist read-only using [the Nginx example](../deploy/default.conf) behind TLS. Verify /profile reload, /verify-email links, CORS, refresh cookies, duplicate tab behavior, access boundaries, actual videos and reports. Repeat E01–14 with dedicated staging accounts and two independent sessions. The committed smoke script intentionally targets localhost only.
7. Use [the EAS profiles](../eas.json) after the owner confirms the provisional Android package and iOS bundle identifier vn.nethoc.elearning. Link the approved Expo project, set the preview and production API URLs separately, configure APNs and FCM credentials, signing, Android service config and distribution devices. Review the icon and splash assets. The internal preview is an installable build. With authorization, run `npx eas-cli@latest build --profile preview --platform all`. Production uses remote build numbering and auto-increment. Do not publish, submit, deploy or tag without separate approval. See [Expo build profiles](https://docs.expo.dev/build/eas-json/).
8. Verify the GitHub workflow on a trusted branch, review audit advisories and enable branch protections when authorized. The pattern scan covers tracked files and common keys, not full history or encoded credentials. CI has read-only contents access, no deployment secrets and no deployment action. Record release sign-off, supported platforms, actual provider evidence, SLAs and costs.

## Monitoring and failure response

- Probe /health/live for HTTP liveness and /health/ready for PostgreSQL availability. Readiness does not check external providers. Monitor 5xx and 429 rates, latency percentiles, database connections, object failures, due publications, expired attempts, outstanding push receipts and failed deliveries. Alert on stalled jobs and unexpected session churn. Use request IDs to correlate redacted logs.
- One process polls every 15 seconds for due rows. Database uniqueness deduplicates logical notifications. Provider sends may repeat after a crash between acceptance and ticket recording. Investigate push_delivery_failed and delivery_job_failed, fix credentials or connectivity, and review failed rows before a targeted retry. In-app notifications remain independent of device permissions. Do not scale horizontally without coordinating job ownership and socket routing.
- For a suspected authorization leak, restrict ingress, preserve redacted evidence, revoke affected sessions, check storage access and investigate before restoring access. For high error rates after release, stop rollout, preserve the current database and return to the previous compatible image and web artifact. Fix schema issues forward. Do not downgrade tables blindly or rely on instant native rollback.

## Backup, recovery and retention

Use a secure PostgreSQL service definition or password file. Keep encrypted database backups, point-in-time recovery and private object versions in separate failure domains. Set the retention period and recovery objectives with the school before launch. Test recovery in isolation after migration changes.

```sh
pg_dump -Fc -f snapshot.dump nethoc_test
createdb nethoc_restore_new
pg_restore -e -d nethoc_restore_new snapshot.dump
```

Check migration version, counts for users, classrooms, enrollments, grades and attachment metadata, plus an ordered checksum of grade IDs and scores. Restore the corresponding private object versions and check content hashes and authorized reads. Prevent outbound email and push on the restore. Run the smoke journey before any approved cutover. The local drill covered PostgreSQL only.

Verification/reset links last 30 minutes, access tokens 10 minutes, rotating refresh credentials 14 days and offline material up to seven days. Expired credentials are rejected. Storage expiration is checked on access. Purge expired challenges and session history according to an approved retention plan while preserving replay detection for live families. No automatic deletion of academic records or self-service account erasure. Route closure requests to a verified school administrator, check applicable retention obligations, revoke sessions and device tokens, remove private copies as authorized and record the decision. Do not expose local outbox or dump files.

## Optional local provider checks

From backend, after npm run build with a loopback nethoc_test in .env.test, run `node scripts/providers.cjs`. It creates a new isolated schema, migrates, seeds synthetic records and starts two container images pinned by digest (Mailpit and Moto). It exercises production-mode route restrictions, SMTP redemption, cookie flags and S3 put, get and delete. Container ports are ephemeral on loopback. Plain local SMTP does not verify production TLS, sender reputation or delivery. No provider token is needed. The script stops its own containers and leaves its QA schema available for inspection.

## Windows emulator build

Use a short disposable checkout path on Windows, for example C:\nh65. With Node 22, Java 21, an Android SDK and dependencies installed, set JAVA_HOME and ANDROID_HOME. Run `npx expo prebuild --platform android --no-install` in the checkout. Never edit generated native files by hand. In the generated android directory use the following PowerShell command. The optional Gradle init script limits object path lengths for Windows Ninja.

```powershell
.\gradlew.bat --init-script ..\scripts\android-short-paths.gradle :app:assembleDebug -PreactNativeArchitectures=x86_64 --max-workers 2 --no-daemon
```

See [CMake object path hashing](https://cmake.org/cmake/help/latest/variable/CMAKE_OBJECT_PATH_MAX.html). This debug APK only targets x86_64 and requires Metro. From the checkout root with an isolated emulator running, set EXPO_PUBLIC_API_URL to http://10.0.2.2:3049/v1 when serving the test API from host loopback. Run `npx expo run:android --device NetHocQA --binary android/app/build/outputs/apk/debug/app-debug.apk` using the actual emulator name. See [Expo local compilation](https://docs.expo.dev/guides/local-app-development/). Never distribute the debug APK as a phone release.

If Android displays a blank screen and logcat shows a chunk parsing ProtocolException in MultipartStreamReader, set `$env:NETHOC_ANDROID_SINGLE_BUNDLE='1'` before launching Expo. Restart the Metro process. This opt-in only changes Android bundle negotiation to omit multipart progress frames. It does not change requests to the Nest API. With CI=1 restart Metro after editing source because file watching is off.

For an isolated offline check, run the API from backend using the test environment after setup:test. Do not use a shared server.

```powershell
$env:NODE_ENV='test'
node --env-file=.env.test -e "require('./dist/main').createApp().then(app=>app.listen(3049,'127.0.0.1'))"
```

Sign in as a test student with a published lesson. Save a reading and download its MP4. Stop only the test API, keep Metro running and cold-start the app. Confirm the downloaded reading and video are available and mark the reading complete. Restart the API and use Thử lại. Check the synchronized manifest and the single Progress row for that student and lesson. Log out and check that the account's learning directory was removed. This exercises an API outage. Use an installed preview without Metro for the separate airplane mode test.

The release icon, adaptive foreground, splash and favicon use the existing Figma book mark in assets/figma/brand-book-white.svg. The blue is #2563EB. See [Expo asset configuration](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/). Check splash appearance on signed builds.
