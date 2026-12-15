# Verification

Run npm ci, npm test, npx tsc --noEmit, npm run lint, npx expo-doctor and npx expo export --platform web at root. Run backend checks against disposable PostgreSQL only. Exercise separate browser profiles and repeat with a reload. Physical device acceptance needs an approved build. Record observed evidence in PROGRESS.

| ID | Journey | Required outcome |
|---|---|---|
| E01 | Register/login, invalid credentials, refresh/revoke, wrong role deep link | Correct session and access; rejected invalid requests |
| E02 | Lecturer X creates class; A joins/approved; B not enrolled; Y unauthorized | Isolated enrollment and ownership |
| E03 | Post future announcement/publish lesson | Only eligible users see at correct time |
| E04 | A completes lesson/adds private note; B opens same lesson | Per-student progress/notes isolated |
| E05 | Assign essay, A submits twice/retries, B separate, grade draft then publish | No duplicate counts, correct grade visibility |
| E06 | Two quiz attempts, timer expiry, retry, hidden answer key, release | Server-enforced attempts and score, idempotent results |
| E07 | Attendance saved, leave requested/decided, summaries updated | Persistent session/student records, correct totals |
| E08 | Direct and class chat, disabled chat, reconnect, unread state | Authorized rooms, durable messages, no duplicates |
| E09 | Lesson Q&A, vote, accepted answer, calendar events | Correct role/lesson/class scope and timestamps |
| E10 | File upload/download/export, media/QR/camera/offline | Actual bytes, permissions, valid export, cache isolation |
| E11 | In-app notifications/push preference, scheduling/retry | Per-user visibility and deduplication |
| E12 | Class report and gradebook with fixture data | Accurate totals, filters, safe export |
| E13 | App/API restart, account switch, expired session, bad network | Persistence, cache cleared, safe loading/error/retry |
| E14 | Android/iOS/Web smoke and deep-link refresh | Correct UI, navigation, documented unsupported cases |

Production gate requires all P0 cases, applicable P1 cases and security checks passed, or explicitly approved non-critical limitations; never waive authorization, privacy, grading integrity, data-loss or critical auth issues.

## What the local checks cover

|Area|Local evidence|Remaining verification|
|---|---|---|
|E01–02|HTTP sign-up, local outbox redemption/reset, refresh reuse, privilege and origin rejection, throttling, two identities per role. Chrome profile reload, guarded link, create, request and approve.|Real mailbox, device link handling and secure storage.|
|E03–04|Draft/future visibility, scheduling, deduplicated notices, private notes, publication, completion and archive tests.|Device cache expiry and revocation.|
|E05–06|Targeted submission, retry, score range, rubric totals, draft/publish, quiz timing, attempt limits, hidden answers, recovery and release. Browser crosses both identities.|Offline or background timer transitions and usability.|
|E07–09|Transactional attendance, leave, session rules, direct and group permissions, socket reconnect and replay, voting, accepted answers, events, role and timezone checks.|Real mobile networking, keyboard, large class load.|
|E10|Private upload, rejects invalid and oversized content, signed URL with wrong bearer, expiry, ranges and removed access. Chrome handles a real chooser and downloads an Excel file. Android API 36 emulator downloaded text and MP4, played private and cached video, denied then granted temporary camera access and returned from the virtual preview to manual code entry.|Live bucket, scan gate, native media and device permissions.|
|E11–12|Scheduled work invoked twice, provider send/receipt stub, notification state, report totals across pages, student filter isolation, PDF and workbook readers.|APNs/FCM receipts, hosted scheduler recovery, larger reports.|
|E13–14|Clean install, app reload, API restart, isolated restore, session transport test, mobile and desktop Chrome, iOS and Android bundle exports. Android debug cold start with the test API down, queued completion, reconnect, DB verification and private folder removal on logout.|Production-like staging, signed phones, browser/device accessibility and final visual comparison.|

## Modules and UI differences

The [107 route inventory](COVERAGE.md) maps historical frames to real entry points. Sign-in and account editing retain the existing forms. The remaining routes use the same tab structure, header, input, button, card and color primitives. Real forms consolidate prototype success dialogs and some dedicated screens. No design approval or pixel comparison is implied.

|Module|Real experience|
|---|---|
|1. Identity|Email verification, password recovery, trusted role, first-login profile, permissions at point of use. No simulated Google login.|
|2. Student classes|Own class list, join, invitation, board, members, comment, leave and archive filter.|
|3. Learning|Reading, notes, user completion, media attachments and native offline library.|
|4. Coursework|Essay draft in memory, persisted submissions, quiz answers and released feedback.|
|5. Student records|Attendance, leave, progress, first completion badge and grade detail through class summaries.|
|6. Lecturer classes|Class creation, settings, membership decisions, schedules and attendance.|
|7. Lecturer content|Per-class editor with draft, scheduled publication, preview and file addition after save.|
|8. Assessment management|Assignment targeting, question bank, attempt analysis, direct or rubric grades, revision, return, release and gradebook.|
|9. Reports|Class/date report, roster pagination, risk flags, PDF and Excel.|
|10. Shared communication|Notifications, calendar, Q&A, text and file conversations with REST history and Socket.IO invalidation.|
|11. Profile and settings|Profile changes, security, device preference, help and logout. No external support ticket service or automated account deletion.|

## Manual platform script

On one physical iOS and Android device each, install the approved preview, sign in separately and repeat E01–14. Record build ID, OS, browser, time and screenshots with synthetic data. Deny then grant camera and notification access. Scan an invalid code, then a lecturer QR. Upload a photo and a PDF. Confirm playback controls, fullscreen, resume, ticket renewal, document page controls and export share sheet. Download a file and text, cancel a second download, relaunch in airplane mode, mark reading complete, reconnect, verify exactly one progress row and confirm deletion on logout. Repeat after student removal and after expiry. No offline timed-quiz submission. Verify TalkBack and VoiceOver order, text scaling, contrast, keyboard clearance, safe areas and tap targets. Repeat Chrome tests in Safari and Firefox before claiming support.

The extended Chrome runner uses test/lesson.mp4, a two-second FFmpeg testsrc2 pattern (128×72, 8 fps, H.264), the repository favicon, and a PDF generated in memory by PDFKit. It checks actual playback time, pause and seek, PDF frame bytes, image decode and the saved completion response. Browser PDF page controls still need manual inspection. Keep video decoder support enabled on the runner.

The local browser runner also signs out of a seeded account, registers a fresh student, redeems the local email link, saves an approved school and student code, signs out, resets the password by email and signs back in. It verifies the former account name is absent. The separate Docker rehearsal omits local outbox reading because mail is inside the isolated container.
