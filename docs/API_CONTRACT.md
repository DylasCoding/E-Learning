# REST contract

Set EXPO_PUBLIC_API_URL to the full /v1 base (localhost for web, emulator host or trusted LAN address for devices). EXPO_PUBLIC_USE_MOCK_API=true only opts into fixtures outside production. No request failure activates demo mode. Query keys start with account ID. Invalidate affected lists on success, show loading, explicit empty and retry on error.

Return {success:true,data} or {success:false,code,message}. Reject unrecognized properties, invalid enums and malformed ISO times. Use 400 invalid, 401 unauthenticated, 403 role, 404 missing or inaccessible, 409 conflict, 429 throttled. Dates UTC, display UTC+7. Lists ordered by stable keys with bounded pagination. IDs opaque. Uploads require owned, validated, finalized private objects.

POST /auth/register {email,password,fullName} registers a student. POST /auth/verify-email {token} activates. POST /auth/login {email,password} returns {user,tokens}. GET /auth/me requires Bearer access. POST /auth/refresh rotates a single-use refresh credential. Reuse revokes family. Web cookies HttpOnly SameSite strict with exact origin checks and production Secure. Native uses SecureStore. POST /auth/logout revokes. POST /auth/forgot-password {email} is non-enumerating. POST /auth/reset-password {token,password} revokes prior sessions. PATCH /users/me edits profile. GET /schools lists approved schools.

GET /classes lists own or enrolled classes. POST /classes {name,subject,semester} creates and generates code. GET and PATCH /classes/{id} read or edit, archive is terminal. POST /classes/join {code} requests membership. GET /classes/{id}/enrollments returns roster. Owner decisions and student leave are conditional transitions. No parallel courses API.
