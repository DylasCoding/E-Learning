# Verification

Run npm ci, npm test, npx tsc --noEmit, npm run lint, npx expo-doctor and npx expo export --platform web at root. Run backend checks against disposable PostgreSQL only. Exercise separate browser profiles and repeat with a reload. Device tests need a signed development build. Record observed evidence in PROGRESS.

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

