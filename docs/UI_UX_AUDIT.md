# Phase 14 UI and UX audit

## Reference and evidence

**December 16 recovery** · All 254 source PNGs have been retrieved. [Source checksums](FIGMA_REFERENCES.csv) are the recorded Figma node IDs, decoded dimensions and SHA-256 hashes. Earlier notes on 403 responses, partial source coverage and plan limits are historical. The latest gallery matches 169 app captures to 169 Figma originals. 85 states still need mapped app captures. Pixel acceptance and interaction acceptance remain open. Counts by module are in the reference recovery table below.

The official Figma connector now reads **UI (Fixed Test)**, node `567:14855`. It supersedes the initial 403 from the web and embed clients. The frame inventory below uses the live canvas. The [interaction inventory](FIGMA_INTERACTIONS.csv) records 1,262 occurrences including repeated component actions, with 904 navigations, 266 back actions, 32 overlay opens, 26 closes, two external URLs, one NONE and 31 UNSUPPORTED. Those 31 require inspection in the prototype. The connector also returned UNSUPPORTED for a detailed sample at 759:19693. Runtime interaction acceptance remains open. [Figma source](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=567-14855)

The secondary reference is commit `3d61beb811032ee30eb88243ab89e43ca084758e`. The starting full-stack branch is `4b5666e`. The baseline [implementation plan](IMPLEMENTATION_PLAN.md) records 254 frames and 1,262 prototype links across eleven modules and a toast section. Its documented flow and frame IDs guide the source audit. The source does not contain the full node or interaction inventory. Numeric node IDs below are copied only where the route source references them. Frame ranges indicate coverage groups when there is no reliable individual match.

## Module review

| Module | Recorded frames | Main deviations in the full-stack starting point | Required work |
|---|---:|---|---|
| 1 · Auth and onboarding | 40 | Login and registration retain forms. Most first-use setup steps are bypassed. | Restore the guided setup for the server-assigned role, including school choice, platform permissions, guide and profile. Preserve verified account policy. |
| 2 · Student home and classes | 24 | Home and catalog consolidated, join preview and status states replaced, class tabs and session views altered. | Restore original route compositions with scoped schedules, progress summaries, classroom board and member data. |
| 3 · Student learning | 20 | Portrait, fullscreen, PDF, reading and notes often resolve to one combined detail. | Restore portrait and landscape controls, PDF and notes screens, chapter list and offline states around real media and progress. |
| 4 · Student assessment | 34 | Essay detail, editor and success routes are consolidated. Quiz state surfaces share a simplified attempt. | Restore statuses, draft, camera, submit confirmation, success, timer, overview and results around persisted attempts and submissions. |
| 5 · Student records | 12 | Transcript, progress, attendance, leave and badges largely share generic report and session pages. | Restore chart, month calendar, leave states, transcripts and badges with real analytics and user-scoped data. |
| 6 · Lecturer classes | 26 | Catalog and home share the generic list. Creation originally jumped to the generic class view. Roster and attendance screens share presentations. | Restore dashboard, class catalog, creation, board, roster, invite, student profile, attendance, leave and announcements. |
| 7 · Lecturer learning | 13 | Creation, preview, file, publish and library routes share generic editors. | Restore original editor, upload and publication steps with real persistence and media. |
| 8 · Lecturer assessment | 24 | Multiple authoring, delivery, grading, review and grid screens are mapped to composite views. | Reconnect distinct task, sheet and table presentations to the assessment services. |
| 9 · Lecturer reports | 9 | Overview, student detail, export and risk screens share a report component. | Restore individual filters, chart, student detail and export flow. |
| 10 · Communication and calendar | 25 | Thread, Q&A, month, week and event states share generic layouts. | Restore distinct signed-in presentations while keeping durable history and realtime invalidation. |
| 11 · Account and settings | 14 | Account forms partially retain original layouts but notification, settings and support routes diverge. | Restore menus, unsaved prompts, email and password flows. Document unavailable policy-dependent actions. |
| Overlays and toasts | 13 | Some interaction results use inline feedback or omit the original overlay. | Replace branch-specific generic feedback with the appropriate original toast or sheet once the underlying operation succeeds. |

## Route audit

| Baseline frame and node | App route | Prototype composition | Full-stack starting route | Required fix or restoration | Evidence |
|---|---|---|---|---|---|
| F001–012/FA | `(auth)/_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| FA03 · 759:25646 | `(auth)/forgot-password.tsx` | FA03 — Quên mật khẩu — Nhập email (khớp Figma node 759:25646) | Password recovery | Aligned the two recovery actions with the bottom margin and retained the real mail request. | API and Chrome checks tracked below. Exact comparison open. |
| F009/F010 · 759:26051 | `(auth)/guide.tsx` | F009 (Hướng dẫn sinh viên) & F010 (Hướng dẫn giảng viên) | Redirect href={ROUTES.AUTH.SPLASH} | Distinct three-step student and lecturer guides with actionable role-specific tabs and entry buttons. | API and Chrome checks tracked below. Exact comparison open. |
| F002 · F003 · F004 | `(auth)/intro.tsx` | F002, F003, F004 — Chuỗi 3 màn hình Giới thiệu | Intro | Restored three illustration cards, chart, progress dots and separate start action. | API and Chrome checks tracked below. Exact comparison open. |
| FA01 · FA01b · 759:25526 | `(auth)/login.tsx` | FA01 & FA01b — Đăng nhập (khớp từng chi tiết Figma node 759:25526) | Login and session | Adjusted form and footer offsets. Production Google sign-in remains unavailable without provider configuration and server verification. | API and Chrome checks tracked below. Exact comparison open. |
| F007/F008 · 759:25918, 759:25558 | `(auth)/permissions.tsx` | F007 (Nhắc bạn đúng lúc · 4/5) & F008 (Ảnh, QR & tệp · 5/5) | Redirect href={ROUTES.AUTH.SPLASH} | Restored the three separate pre-permission screens. OS grants require native verification. Push registration needs a configured EAS project. | API and Chrome checks tracked below. Exact comparison open. |
| F011/F012 · 759:26216 | `(auth)/profile-setup.tsx` | F011 (Hồ sơ sinh viên) & F012 (Hồ sơ giảng viên) — Thiết lập · 3 / 5 | Redirect href={ROUTES.AUTH.SPLASH} | Restored date of birth, academic year, class code, upload and role-specific metadata. Student number remains separately editable. The new avatar is private to the owner. | API and Chrome checks tracked below. Exact comparison open. |
| FA02 · FA02c · FA02d · 759:25602 | `(auth)/register.tsx` | FA02, FA02c, FA02d — Đăng ký tài khoản (khớp Figma node 759:25602) | Student registration | Restored registration spacing. The required minimum password length is 12 in the API. The design helper says 8. | API and Chrome checks tracked below. Exact comparison open. |
| F005 · 759:25726 | `(auth)/role.tsx` | F005 — Chọn vai trò (Thiết lập · 1 / 5) | Redirect href={ROUTES.AUTH.SPLASH} | Restored unselected and checked cards. Each account can confirm only the server-assigned role. | API and Chrome checks tracked below. Exact comparison open. |
| F006 · 759:25806 | `(auth)/school.tsx` | F006 — Chọn trường (Thiết lập · 2 / 5) | Redirect href={ROUTES.AUTH.SPLASH} | Restored school search, selection and manual entry. City and level filters await approved metadata. | Source restored. Browser and native comparison evidence below. |
| F001 · 759:26241 | `(auth)/splash.tsx` | F001 — Màn hình khởi động (exact match to Figma node 759:26241) | Session restore | Adjusted vertical padding and retained the animated loading bar and session routing. | API and Chrome checks tracked below. Exact comparison open. |
| FA02b · 759:25624 | `(auth)/verify-email.tsx` | FA02b — Đăng ký — Xác thực email (khớp Figma node 759:25624) | Verify | Restored the inbox panel, resend request and dismissible receipt. Password reset and verification token redemption still use their own secure forms. | API and Chrome checks tracked below. Exact comparison open. |
| F051 · F052 · F077 · F087 · F101 | `(lecturer)/(tabs)/_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| F052 | `(lecturer)/(tabs)/classes.tsx` | useMockDbStore, useAuthStore, useDevScenarioStore · local / read | ClassList | Restored cover cards, search, filters, archive and sheet. Search and filter responses are server-backed. The queue supplies class-specific pending counts. | Restored. Baseline and current captured at 390 × 844. |
| F077 · 759:20552 | `(lecturer)/(tabs)/grading.tsx` | F077 — Hàng đợi chấm bài (Tab 3 Giảng viên: 20 bài chờ chấm & Trạng thái rỗng sau khi chấm hết) | WorkList tab | Restored grouping, filters, real grading queue and targeted connection to grading. Individual grading editor still needs F078 restoration. | Chrome selected the class, opened the correct submission and released its grade. |
| F051 | `(lecturer)/(tabs)/index.tsx` | useMockDbStore, useAuthStore, useDevScenarioStore · leaveRequests | ClassList home | Restored lecturer dashboard with today’s sessions, ungraded and leave counts, notifications and recent class. Graded percentage uses latest active essay submissions when the denominator is positive. | Source restored. Browser and native comparison evidence below. |
| F087 · 759:22075, 759:22152 | `(lecturer)/(tabs)/messages.tsx` | F087 — Tin nhắn — Danh sách (GV) & Trống (GV) | Inbox | Restored lecturer inbox, empty state and quick actions with real conversation previews and unread counts. | Browser verified access to the student message. |
| F101 | `(lecturer)/(tabs)/profile.tsx` | F101 — Tài khoản giảng viên | AccountOverview | Restored lecturer menu, back and archive route. | Captured in Chrome, visual acceptance open. |
| F051–062 | `(lecturer)/_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| F075 · F075-S · 759:21366 | `(lecturer)/assignments/assign.tsx` | F075 (Giao bài: Chọn nhiều lớp & Lỗi hạn nộp trước ngày mở) + F075-S (Giao bài thành công) | WorkForm | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F071 | `(lecturer)/assignments/create-essay.tsx` | F071 — Tạo bài tập tự luận (Nháp · Đã lưu lúc 09:40 & Lỗi · Thiếu trường bắt buộc) | WorkForm | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F078 | `(lecturer)/assignments/grade/[id].tsx` | F078 — Chấm bài tự luận (Đang chấm · Điểm chưa lưu & Đã chấm · Đã lưu, chưa trả) | WorkDetail | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F082 | `(lecturer)/assignments/gradebook/[id].tsx` | F082 — Sổ điểm lớp (Bảng ma trận cuộn ngang có cột Sinh viên cố định + Chạm ô điểm để sửa + TOAST excel) | LearningView report | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F069 · F070 · 759:19839 | `(lecturer)/assignments/list.tsx` | F069 (Danh sách bài đã giao: Mặc định & Rỗng) + F070 (BottomSheet Chọn loại bài) | WorkList | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F081 | `(lecturer)/assignments/question-analysis/[id].tsx` | F081 — Phân tích câu hỏi (Mặc định · 40 lượt làm) | WorkDetail | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F074 | `(lecturer)/assignments/question-bank.tsx` | F074 — Ngân hàng câu hỏi (Mặc định · Rỗng · Đã chọn N câu hỏi) | WorkForm quiz | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F073 | `(lecturer)/assignments/quiz-questions.tsx` | F073 — Soạn câu hỏi (Đang sửa · Câu 4 + TOAST saveq) | WorkForm quiz | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F080 | `(lecturer)/assignments/quiz-result/[id].tsx` | F080 — Kết quả bài kiểm tra (Chưa công bố · Chỉ giảng viên xem & Đã công bố · Sinh viên thấy kết quả) | WorkDetail | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F072 | `(lecturer)/assignments/quiz-setup.tsx` | F072 — Thiết lập bài kiểm tra (Bước 1/3) | WorkForm quiz | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F079 · F079-S · 759:21401 | `(lecturer)/assignments/return.tsx` | F079 (Nhận xét & trả bài: Một sinh viên / Trả nhiều bài) + F079-S (Đã trả bài thành công) | WorkList | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F076 | `(lecturer)/assignments/tracking/[id].tsx` | F076 — Theo dõi nộp bài (Mặc định · Tab Chưa nộp + TOAST remind) | WorkDetail | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F055 | `(lecturer)/class/[id].tsx` | useMockDbStore · local / read | ClassSpace | Shared original board renders authorized posts, counts, comments, tabs and class menu. | Browser comparisons below. Exact parity open. |
| F057 | `(lecturer)/class/add-students/[id].tsx` | Manual contacts and XLSX | Students | Original upload, validation, skip and preview with real acceptance. | See targeted evidence below. |
| F059–060 | `(lecturer)/class/attendance-history/[id].tsx` | useMockDbStore, mockData · local / read | LearningView | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F059–060 | `(lecturer)/class/attendance/[id].tsx` | useMockDbStore, mockData · local / read | LearningView | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F054 | `(lecturer)/class/create-success.tsx` | local / child UI · local / read | ClassSpace | Dedicated success screen and QR share card. Loads the authorized saved class and its private cover. Real QR and clipboard. Zalo and Messenger use the platform share surface. | Restored in source. Browser and Figma results tracked below. |
| F053 | `(lecturer)/class/create.tsx` | useMockDbStore, useAuthStore · createClass | ClassForm | Original two-column form, schedule rows, pickers and footer. Writes real fields, schedule and auto-join policy. Private image upload with retry on the created class. See the nine module 6 comparisons below. | Restored in source. Browser and Figma results tracked below. |
| F061 | `(lecturer)/class/leave-approvals.tsx` | useMockDbStore, useAuthStore, mockData · leaveRequests, updateLeaveStatus | LearningView | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F062 | `(lecturer)/class/post-announcement/[id].tsx` | useMockDbStore, useAuthStore · createAnnouncement | PostForm | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F055-S / F055-A | `(lecturer)/class/settings/[id].tsx` | useMockDbStore · updateClass, archiveClass | ClassForm | Restored fields, archive confirmation, cancel, save and read-only reentry. | Browser comparisons below. Exact parity open. |
| F058 | `(lecturer)/class/student-profile/[id].tsx` | useMockDbStore, mockData · local / read | LearningView report | Per-student academic summary, teacher note, chat and report. | Browser comparisons and checks below. |
| F056 | `(lecturer)/class/students/[id].tsx` | useMockDbStore, mockData · local / read | Students | Active and pending tabs, paged search, approve, reject and remove. | Browser comparisons and checks below. |
| F063–068 | `(lecturer)/lessons/create.tsx` | local / child UI · local / read | LessonEditor | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F068 · F068-D | `(lecturer)/lessons/library.tsx` | F068 (Thư viện tài liệu: Mặc định & Rỗng) + F068-D (Chi tiết tài liệu) | Library | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F063 | `(lecturer)/lessons/manage.tsx` | useMockDbStore · local / read | Library | Restored the class selector, chapters, item badges and options using server data. Chapter creation uses the existing lesson form. Reorder and deletion controls in the prototype still need a supported real flow. | Chrome opened the manager and published a lesson. |
| F067 | `(lecturer)/lessons/preview.tsx` | F067 — Xem trước bài giảng như sinh viên | LessonPreview | Different clip, lecturer metadata, document count and system bars. Match test media and remeasure. | Web flow passed, pixel review open. |
| F066 · F066-S | `(lecturer)/lessons/publish.tsx` | F066 (BottomSheet Đăng & hẹn giờ) & F066-S (Đã hẹn giờ / Đã đăng bài giảng thành công) | LessonEditor | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F065 · 759:21711, 759:21722 | `(lecturer)/lessons/upload.tsx` | local / child UI · local / read | LessonEditor | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F083 · 759:23196 | `(lecturer)/reports/[id].tsx` | local / child UI · local / read | LearningView report | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F085 · 759:23321, 759:23405, 759:23350 | `(lecturer)/reports/at-risk/[id].tsx` | F085 — Sinh viên cần chú ý (Mặc định & Trống | LearningView report risk | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F086 · F086-E | `(lecturer)/reports/export/[id].tsx` | F086 (Xuất báo cáo: Mặc định / Đang xuất / Hoàn tất) + F086-E (Thất bại) | LearningView report | Restored configurable export, pending, completed and retry states, and opens actual PDF/XLSX. The date filter follows the overview. | Restored. Verify both formats, selections and error state. |
| F084 · 759:23257 | `(lecturer)/reports/student/[id].tsx` | F084 — Báo cáo sinh viên (Mặc định | LearningView report | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F093–106 | `(shared)/_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| F092-D · 759:22926 | `(shared)/calendar/[id].tsx` | F092-D — Chi tiết sự kiện lịch | CalendarView | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F092-N · 759:22897 | `(shared)/calendar/create.tsx` | F092-N — Tạo sự kiện lịch | CalendarView | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F092 | `(shared)/calendar/month.tsx` | F092 — Lịch tháng (Có sự kiện GV / Ngày trống GV / Có sự kiện HS) | CalendarView | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F092-W · 759:22964, 759:23043 | `(shared)/calendar/week.tsx` | F092-W — Lịch tuần — Có buổi học & Ngày trống (matching Figma 759:22964 & 759:23043) | CalendarView week | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F102 | `(shared)/change-password.tsx` | F102 — Đổi mật khẩu | SettingsView mode="password" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F088 · F088-D · F088-N · 759:22821 | `(shared)/chat/[id].tsx` | F088 (Chat 1-1: Mặc định GV/HS, Đang nhập, Lỗi gửi) + F088-D (Xóa tin nhắn) + F088-N (Nhận tin mới) | ChatPage | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F089 | `(shared)/chat/group/[id].tsx` | F089 — Chat nhóm (Mặc định GV, Chat tắt GV, Mặc định HS) | ChatPage | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F095 · F106 | `(shared)/edit-profile.tsx` | F095 (Chỉnh sửa hồ sơ · Mặc định & Đã thay đổi) + F106 (Xác nhận chưa lưu hồ sơ) | Profile and /schools | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F100 | `(shared)/help.tsx` | F100 — Trợ giúp và hỗ trợ | SettingsView mode="support" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F098 | `(shared)/notification-settings.tsx` | F098 — Cài đặt thông báo | SettingsView mode="notifications" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F093 | `(shared)/notifications.tsx` | F093 — Hộp thông báo hệ thống | Notifications | Restored notification panel, unread filter, true read state and deep links. | Browser verified unread filter and mark-all-read. |
| F091 | `(shared)/qa/[id].tsx` | F091 — Chi tiết câu hỏi (Mặc định GV & HS + TOAST correct / comment) | Discussion | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F090 | `(shared)/qa/list.tsx` | F090 — Hỏi đáp bài học (Danh sách GV / Trống GV / Danh sách HS) | Discussion | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F090-N · 759:22855 | `(shared)/qa/new.tsx` | F090-N — Đặt câu hỏi mới | Discussion | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F099 · F104 | `(shared)/security.tsx` | F099 (Bảo mật tài khoản) + F104 (Xác nhận xóa tài khoản) | SettingsView mode="settings" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F097 | `(shared)/settings.tsx` | F097 — Cài đặt (gồm xóa cache TOAST — cache & Dev Scenario Switcher cho Mock API) | SettingsView mode="settings" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F105 | `(shared)/support-form.tsx` | F105 — Form liên hệ hỗ trợ | SettingsView mode="support" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F013 · F014 · F031 · F087 · F094 | `(student)/(tabs)/_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| F031 · 759:23577 | `(student)/(tabs)/assignments.tsx` | F031 — Danh sách bài tập (Cần làm · Đã nộp · Quá hạn + Lọc theo lớp + Trạng thái rỗng) | WorkList tab | Restored original status pills, class selector and cards. Server returns only the current student’s status and released score. | Restored. Check F031 selected, empty and overdue states. |
| F014 · 759:18501 | `(student)/(tabs)/classes.tsx` | F014 — Danh sách lớp của tôi | ClassList | Original covers, underline tabs, card layout and empty state. Catalog reads real active and archived membership pages and assignment counts. Requests and invites remain actionable. | Restored in source. Browser and Figma results tracked below. |
| F013 · 759:18382 | `(student)/(tabs)/index.tsx` | F013 — Trang chủ sinh viên | ClassList home | Restored student dashboard cards using today’s sessions, upcoming work, resume and announcement data. Time spent is unavailable because no daily study timer exists. | Source restored. Browser and native comparison evidence below. |
| F087 · 759:22181 | `(student)/(tabs)/messages.tsx` | F087 — Tin nhắn — Danh sách (HS) | Inbox | Restored the student inbox header, search, filter and rows. The class conversation entry opens a sheet. | Browser verified group chat access and sent message. |
| F094 | `(student)/(tabs)/profile.tsx` | F094 — Tài khoản (Sinh viên) | AccountOverview | Restored student account menu and archive route. | Captured in Chrome, visual acceptance open. |
| F013–022 | `(student)/_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| F034 | `(student)/assignments/camera.tsx` | F034 — Chụp ảnh bài làm (Camera chụp nhiều trang · Xem trước các trang · Cắt và xoay) | WorkList | Restored camera, preview, rotate, crop, removal and multi-page attachment to the private draft. | Chromium virtual camera, physical device pending. |
| F033 · F033-D · F035 | `(student)/assignments/compose/[id].tsx` | F033 (Soạn bài làm · Đang tải lên · Lỗi tệp quá lớn) + F033-D (Bản nháp) + F035 (Modal xác nhận nộp) | WorkDetail | Restored text, HTTPS link, private draft persistence, attachment list and separate late and on-time review screens. The server checks version and reviewed file IDs in one transaction. | Source restored. Latest runtime results below. |
| F032 · 759:23716 | `(student)/assignments/essay/[id].tsx` | F032 — Chi tiết bài tập tự luận (4 trạng thái: Chưa nộp · Đã nộp · Trả lại làm lại · Đã chấm) | WorkDetail | Restored original detail status cards and compose CTA. Owner-only submission history displays real attachments and released/returned feedback. | Source restored. Latest runtime results below. |
| F037 · 759:24128 | `(student)/assignments/quiz/[id].tsx` | F037 — Giới thiệu bài kiểm tra (Đang mở · Chưa mở · Đã đóng) | WorkDetail | Bound the intro to server time, open window, attempt limits, resume and attempt history. | Chrome workflow tested. Visual acceptance open. |
| F043 · 759:24699 | `(student)/assignments/quiz/result/[id].tsx` | F043 — Kết quả bài kiểm tra (Có điểm ngay · Chờ GV công bố) | AttemptPage | Own waiting and released results, elapsed time, submission timestamp and attempt number. No projected release date is supplied. | Chrome workflow tested. Visual acceptance open. |
| F044 | `(student)/assignments/quiz/review/[id].tsx` | F044 — Xem lại bài & nhận xét (Đáp án và giải thích) | AttemptPage | Dedicated review shows answers and only authorized keys. | Captured in Chrome, visual acceptance open. |
| F038 · F039 · F040 · F038-R · F041 · F042 | `(student)/assignments/quiz/take/[id].tsx` | F038 (1 đáp án) · F039 (Nhiều đáp án) · F040 (Điền từ) · F038-R (Mất kết nối) | AttemptPage | One question at a time, saved answers, server deadline, transient flags, question list, confirmation and retry. F040 now uses the 200 character limit. F038 uses a separate student hint, F042 has separate confirmation and deadline states. Offline selections remain in memory until saved. | Chrome workflow tested. Visual acceptance open. |
| F036 | `(student)/assignments/success.tsx` | F036 — Nộp bài thành công (Nộp đúng hạn / Nộp muộn) | WorkList | Restored the submission receipt, time, word count, file list and list route. Pending eligible submissions can be withdrawn to a private draft. | See the module 4 verification log. |
| F016 · F022 | `(student)/class/[id].tsx` | Board with inline members and options | ClassSpace | Figma has separate destinations for the lesson list, assignments and roster. Menu opens the leave confirmation directly. Restored those routes, the two original covers and the bottom tabs. Attendance and grades remain reachable beneath the board. | Chrome used the feed and cancelled leaving. Announcement files and the settings layer under the modal still differ. |
| F018 | `(student)/class/members/[id].tsx` | Inline tab in class detail | ClassSpace | Dedicated search page with the signed-in roster and instructor conversation. Presence requires server data. | Chrome navigated, searched and cleared the search. |
| F017 | `(student)/class/announcement/[id].tsx` | F017 — Chi tiết thông báo — Nội dung và bình luận | AnnouncementView | Restored the author header, reading card and comment composer. The prototype file row still requires an announcement attachment binding. | Browser published, commented and reloaded successfully. |
| F015-Q | `(student)/class/join-qr.tsx` | F015-Q — Tham gia lớp — Quét mã QR | Scanner | Restored dark scanner composition. Real camera and manual entry use the existing join route. Web offers manual entry. | Source restored. Native camera placement needs device comparison. |
| F015 · F015-R | `(student)/class/join.tsx` | F015 & F015-R — Tham gia lớp bằng mã (Xem trước · Mã sai · Chờ duyệt · Bị từ chối · Đã tham gia) | Join | Original preview, status panels and confirmation. Server preview, pending, rejected, already joined and QR-prefilled code. Existing site codes are still accepted. | Restored in source. Browser and Figma results tracked below. |
| F021 | `(student)/class/materials/[id].tsx` | F021 — Tài liệu lớp (Thư mục và tệp · Rỗng) | Library | Dedicated library with search, chapter folders, item selection and download. File labels use the lesson title and detected type. The current storage schema has no original filename or page count. | Chrome verified empty, populated, filter and authenticated download. |
| F020 · 759:18992, 759:19057, 759:19123 | `(student)/class/session/[id].tsx` | F020 — Chi tiết buổi học | LearningView | Restored session status and detail using scoped meeting records. Online meeting link, agenda and meeting-specific attachments are still unavailable. | Source restored. Browser and native comparison evidence below. |
| F046 | `(student)/grades/[id].tsx` | F046 — Chi tiết điểm một lớp | LearningView report | Class average, timeline and links to released work, with ungraded work kept distinct. | Browser compared. Weight and ranking rules open. |
| F048 · 759:25091 | `(student)/grades/attendance.tsx` | F048 — Điểm danh của tôi (Tháng 10/2026) | LearningView | Student month view, class picker, per-session attendance, totals and request history. Navigation from a calendar date carries its meeting. | Targeted API and browser verification below. |
| F050 · 759:25380 | `(student)/grades/badges.tsx` | F050 — Huy hiệu & thành tích (Bộ sưu tập · Modal nhận huy hiệu mới) | LearningView report | Six earned states from the API, filtered collection and full-screen milestone view. | Both frames compared. See the module 5 follow-up. |
| F045 · 759:24898 | `(student)/grades/index.tsx` | F045 — Bảng điểm tổng (Đã có điểm · Chưa có điểm) | LearningView report | Restored semester selection, score card, bar chart, class rows and navigation using released records. No invented course ranks. | Browser rendered with persisted grades. |
| F049 · F049-C · 759:25233 | `(student)/grades/leave-request.tsx` | F049 (Gửi đơn xin nghỉ · Soạn đơn · Chờ duyệt · Đã duyệt · Từ chối) + F049-C (Xác nhận huỷ) | LearningView | Separate compose, pending, approved, rejected and cancellation states. A route ID keeps the selected decision visible after reload. Private proof stays with its original request. | Targeted API and browser verification below. |
| F047 · 759:25024 | `(student)/grades/progress.tsx` | F047 — Tiến độ học tập (Donut chart 75% + tiến độ từng lớp) | LearningView report | Restored the progress ring, on-time counts and class cards from actual course data. | Browser rendered the original composition with API data. |
| F023 · 759:17523, 759:17567 | `(student)/lessons/index.tsx` | F023 — Bài học của lớp | Library | Restored the chapter accordion and progress card, using published lessons and the student summary. Scheduled content stays private until publication. | Published and locked API states captured. Locked rows expose only chapter ID, order and release time. |
| F028 | `(student)/lessons/notes/[id].tsx` | F028 — Ghi chú cá nhân (Mặc định theo mốc thời gian · Rỗng · Đang sửa tại 01:40) | Reading | Restored the dedicated sheet and timestamp cards. Save, reload, edit and delete use private note endpoints. | Restored. Browser workflow and baseline/current captures passed. |
| F029 | `(student)/lessons/offline.tsx` | F029 — Bài học đã tải (offline) (Đang ngoại tuyến · Rỗng · Đang tải Wi-Fi · Hết bộ nhớ) | Offline | Real downloaded files, active progress, cancellation, Wi-Fi status and low storage use the device. | Empty browser comparison and Android cache verification available. Wi-Fi transfer and low storage comparisons pending. |
| F027 | `(student)/lessons/pdf/[id].tsx` | F027 (Xem PDF / slide · Trang 3/12) & F027-E (Lỗi tải PDF) | Reading | Split the PDF route into a document-specific view with authorized bytes and empty state. Page count, page navigation and zoom use a local PDF.js canvas. Older files may have no filename. | Source restored. Latest runtime results below. |
| F026 | `(student)/lessons/reading/[id].tsx` | F026 — Bài học dạng đọc (Đang đọc · Đã học) | Reading | Restored the reading header, completion badge and text card with real lesson content. Kept media, notes and offline entry points. | Source restored. Latest runtime results below. |
| F025 | `(student)/lessons/video-landscape/[id].tsx` | F025 — Video player – ngang (Hiện điều khiển · Ẩn điều khiển tự động · Chạm để hiện) | Reading | Restored fullscreen composition at 844 × 390. Real protected video, play, pause, seek, elapsed time, orientation request and hide controls. | Chrome playback and replay passed. Android rotated, ended and replayed a local test clip at f406c34. The original Figma footage is missing. |
| F024 · 759:17611 | `(student)/lessons/video/[id].tsx` | F024 — Video player – dọc | Reading | Protected portrait playback, pause, seek, speed, progress, full screen and retry on the dedicated video route. | Four Chrome comparisons. Android playback and timestamp persistence verified. |
| F001 | `_layout.tsx` | local / child UI · guard | Stack / route guard | Keep the protected stack and check tab order, overlays and back behavior against the prototype. | Source mapped. Interaction comparison pending. |
| F001 | `explore.tsx` | local / child UI · local / read | Redirect href="/" | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |
| F001 | `index.tsx` | local / child UI · local / read | Root redirect | Compare rendering and reachability through real navigation. Shared components may differ. | Unchanged route source. Visual and interaction checks pending. |

## Verification log

The initial table is a route and source audit. Individual variant screenshot comparisons are not complete.

### First restoration checkpoint

Chrome ran the complete two-account integration journey on the exported real frontend and PostgreSQL API. The new checks covered the original class creation, success and enrollment preview, enrollment after reload, lesson chapters, note CRUD with reload, essay confirmation and requested report columns. The earlier smoke failed on an ambiguous class-name locator and passed after scoping it to active content. Frontend lint and typecheck passed, as did 5 frontend and 16 backend tests. A Prisma typing error in the personal assignment list was fixed by making the selected relation shapes consistent while keeping the account predicate.

Captured 12 pairs at 390 × 844. Local output is backend/.local/phase14 with individual PNGs and `comparison-1.png` through `comparison-4.png`. The clean Git archive served the prototype with its original fixtures. The real app used the disposable PostgreSQL test data. F054 matched the class name and code across both runs. F053 matched the title entry. Other cards, dates, media, read counts and display states differ. An absolute RGB channel difference above 18 marked 0.75% of pixels in F086, 0.86% in F036, 1.39% in F053, 2.83% in F054 and 3.08% in F014. F015 preview differed by 28.18%, mostly around fixture chips, content and the actual enrollment panel. These are descriptive screenshot comparisons to the baseline. They do not certify design parity.

For the next verification run, set NETHOC_SCREENSHOTS to a local output directory and NETHOC_BASELINE_DIST to a web export of a clean archive at 3d61beb. Use [the browser smoke instructions](TEST_PLAN.md). Later entries record the first primary comparisons. No screenshot acceptance threshold was substituted for the user's requirement.

### Second restoration checkpoint

The two-role Chrome run against PostgreSQL passed including the F063 manager, F077 class filter and grading, the F032 → F033 → F035 → F036 essay flow with a private PDF read back after submission, F025 play and replay, and onboarding at 390 × 844. The Git archive run produced 32 equal-size portrait pairs and one 844 × 390 landscape pair in backend/.local/phase14/verified. Among the portrait pairs F007 and F008 had zero pixels over the prior RGB threshold, F033 and F036 each had 0.84%, F005 had 22.63% and F015 had 28.17%. Data and available operations differ. These numbers only describe the Git comparison. The Android emulator rotated, played the protected clip and returned to portrait. At the end the emulator still displayed the loading label. Replay verification on Android needs a fresh Metro bundle.

### Live source follow-up

The first pass hit the Education plan MCP limit. The connector became available again on 16 December. See the inventory and latest verification section for recovery. Files under backend/.local/phase14 include canvas.xml with the complete layer geometry, frames.json, the reference PNGs in figma, and four detailed classroom contexts. All PNGs decoded. The four toast renders include their outer shadow. F054 measures 390 × 865 in the source. All 1,262 combinations of source and interaction IDs are distinct. All 936 explicit frame and overlay destinations resolve to inventory rows.

## Live frame inventory

The 254 rows map source variants to their intended screen or overlay. Routes start under src/app, with shared components under src. Read each row with the route audit above for implementation differences. Mapping establishes source coverage. All rows remain open for exact visual and interaction approval. The link counts use the first nine complete sections of the page response, then the complete sections for modules 6, 11 and toasts to avoid the 1,000 occurrence limit.

| Module | Node | Figma frame | Size | Target | Links | Reference PNG |
|---|---|---|---|---|---:|---|
| 1 | [759:25526](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25526) | FA01 — Đăng nhập — Mặc định | 390 × 844 | `(auth)/login.tsx` | 5 | Yes |
| 1 | [759:25558](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25558) | F008 — Quyền máy ảnh và thư viện — Mặc định | 390 × 844 | `(auth)/permissions.tsx` | 4 | Yes |
| 1 | [759:25579](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25579) | FA01b — Đăng nhập — Lỗi xác thực | 390 × 844 | `(auth)/login.tsx` | 1 | Yes |
| 1 | [759:25602](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25602) | FA02 — Đăng ký — Mặc định | 390 × 844 | `(auth)/register.tsx` | 7 | Yes |
| 1 | [759:25624](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25624) | FA02b — Đăng ký — Xác thực email | 390 × 844 | `(auth)/verify-email.tsx` | 4 | Yes |
| 1 | [759:25646](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25646) | FA03 — Quên mật khẩu — Nhập email | 390 × 844 | `(auth)/forgot-password.tsx` | 3 | Yes |
| 1 | [759:25665](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25665) | F003 — Giới thiệu 2 — Mặc định | 390 × 844 | `(auth)/intro.tsx` | 2 | Yes |
| 1 | [759:25698](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25698) | F004 — Giới thiệu 3 — Mặc định | 390 × 844 | `(auth)/intro.tsx` | 1 | Yes |
| 1 | [759:25726](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25726) | F005 — Chọn vai trò — Mặc định | 390 × 844 | `(auth)/role.tsx` | 4 | Yes |
| 1 | [759:25746](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25746) | F005 — Chọn vai trò — Đã chọn giảng viên | 390 × 844 | `(auth)/role.tsx` | 3 | Yes |
| 1 | [759:25765](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25765) | F005 — Chọn vai trò — Đã chọn sinh viên | 390 × 844 | `(auth)/role.tsx` | 2 | Yes |
| 1 | [759:25784](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25784) | F006 — Chọn trường — Lỗi dữ liệu | 390 × 844 | `(auth)/school.tsx` | 3 | Yes |
| 1 | [759:25806](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25806) | F006 — Chọn trường — Mặc định | 390 × 844 | `(auth)/school.tsx` | 4 | Yes |
| 1 | [759:25832](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25832) | F006 — Chọn trường — Nhập trường thủ công | 390 × 844 | `(auth)/school.tsx` | 3 | Yes |
| 1 | [759:25853](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25853) | F006 — Chọn trường — Trống | 390 × 844 | `(auth)/school.tsx` | 4 | Yes |
| 1 | [759:25877](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25877) | F006 — Chọn trường — Đang tìm trường | 390 × 844 | `(auth)/school.tsx` | 3 | Yes |
| 1 | [759:25899](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25899) | F006 — Chọn trường — Đã chọn trường thủ công | 390 × 844 | `(auth)/school.tsx` | 2 | Yes |
| 1 | [759:25918](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25918) | F007 — Quyền thông báo — Mặc định | 390 × 844 | `(auth)/permissions.tsx` | 4 | Yes |
| 1 | [759:25939](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25939) | F007 — Quyền thông báo — Yêu cầu cấp quyền | 390 × 844 | `(auth)/permissions.tsx` | 3 | Yes |
| 1 | [759:25959](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25959) | F008 — Quyền máy ảnh và thư viện — Yêu cầu quyền máy ảnh | 390 × 844 | `(auth)/permissions.tsx` | 4 | Yes |
| 1 | [759:25979](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25979) | F008 — Quyền máy ảnh và thư viện — Yêu cầu quyền thư viện | 390 × 844 | `(auth)/permissions.tsx` | 3 | Yes |
| 1 | [759:25999](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25999) | F009 — Hướng dẫn sinh viên — Bước 2 | 390 × 844 | `(auth)/guide.tsx` | 3 | Yes |
| 1 | [759:26023](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26023) | F009 — Hướng dẫn sinh viên — Bước 3 | 390 × 844 | `(auth)/guide.tsx` | 8 | Yes |
| 1 | [759:26051](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26051) | F009 — Hướng dẫn sinh viên — Mặc định | 390 × 844 | `(auth)/guide.tsx` | 8 | Yes |
| 1 | [759:26080](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26080) | F010 — Hướng dẫn giảng viên — Bước 2 | 390 × 844 | `(auth)/guide.tsx` | 3 | Yes |
| 1 | [759:26100](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26100) | F010 — Hướng dẫn giảng viên — Bước 3 | 390 × 844 | `(auth)/guide.tsx` | 3 | Yes |
| 1 | [759:26120](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26120) | F010 — Hướng dẫn giảng viên — Mặc định | 390 × 844 | `(auth)/guide.tsx` | 8 | Yes |
| 1 | [759:26146](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26146) | F011 — Hồ sơ sinh viên — Chọn nguồn ảnh đại diện | 390 × 844 | `(auth)/profile-setup.tsx` | 8 | Yes |
| 1 | [759:26158](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26158) | F002 — Giới thiệu 1 — Mặc định | 390 × 844 | `(auth)/intro.tsx` | 2 | Yes |
| 1 | [759:26191](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26191) | F011 — Hồ sơ sinh viên — Lỗi dữ liệu | 390 × 844 | `(auth)/profile-setup.tsx` | 3 | Yes |
| 1 | [759:26216](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26216) | F011 — Hồ sơ sinh viên — Mặc định | 390 × 844 | `(auth)/profile-setup.tsx` | 4 | Yes |
| 1 | [759:26241](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26241) | F001 — Màn hình khởi động — Mặc định | 390 × 844 | `(auth)/splash.tsx` | 2 | Yes |
| 1 | [759:26257](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26257) | F011 — Hồ sơ sinh viên — Từ chối quyền ảnh | 390 × 844 | `(auth)/profile-setup.tsx` | 6 | Yes |
| 1 | [759:26268](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26268) | F012 — Hồ sơ giảng viên — Lỗi dữ liệu | 390 × 844 | `(auth)/profile-setup.tsx` | 3 | Yes |
| 1 | [759:26296](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26296) | F012 — Hồ sơ giảng viên — Mặc định | 390 × 844 | `(auth)/profile-setup.tsx` | 4 | Yes |
| 1 | [759:26360](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26360) | F006 — Chọn trường — Mặc định (GV) | 390 × 844 | `(auth)/school.tsx` | 4 | Yes |
| 1 | [759:26386](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26386) | F007 — Quyền thông báo — Mặc định (GV) | 390 × 844 | `(auth)/permissions.tsx` | 5 | Yes |
| 1 | [759:26407](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26407) | F008 — Quyền máy ảnh và thư viện — Mặc định (GV) | 390 × 844 | `(auth)/permissions.tsx` | 5 | Yes |
| 1 | [759:26428](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26428) | FA02c — Đăng ký — Lỗi dữ liệu | 390 × 844 | `(auth)/register.tsx` | 6 | Yes |
| 1 | [759:26450](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26450) | FA02d — Đăng ký — Đã điền | 390 × 844 | `(auth)/register.tsx` | 4 | Yes |
| 2 | [759:18382](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18382) | F013 — Trang chủ sinh viên — Mặc định | 390 × 844 | `(student)/(tabs)/index.tsx` | 10 | Yes |
| 2 | [759:18440](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18440) | F013 — Trang chủ sinh viên — Đang tải | 390 × 844 | `(student)/(tabs)/index.tsx` | 6 | Yes |
| 2 | [759:18471](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18471) | F013 — Trang chủ — Chưa tham gia lớp | 390 × 844 | `(student)/(tabs)/index.tsx` | 6 | Yes |
| 2 | [759:18501](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18501) | F014 — Danh sách lớp của tôi — Mặc định · Lớp đang học | 390 × 844 | `(student)/(tabs)/classes.tsx` | 9 | Yes |
| 2 | [759:18543](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18543) | F014 — Danh sách lớp của tôi — Rỗng · Chưa có lớp | 390 × 844 | `(student)/(tabs)/classes.tsx` | 6 | Yes |
| 2 | [759:18564](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18564) | F014 — Danh sách lớp của tôi — Lớp đã lưu trữ | 390 × 844 | `(student)/(tabs)/classes.tsx` | 7 | Yes |
| 2 | [759:18594](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18594) | F015 — Tham gia lớp bằng mã — Mặc định · Xem trước lớp | 390 × 844 | `(student)/class/join.tsx` | 5 | Yes |
| 2 | [759:18625](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18625) | F015 — Tham gia lớp bằng mã — Mã sai | 390 × 844 | `(student)/class/join.tsx` | 4 | Yes |
| 2 | [759:18645](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18645) | F015 — Tham gia lớp bằng mã — Chờ giảng viên duyệt | 390 × 844 | `(student)/class/join.tsx` | 6 | Yes |
| 2 | [759:18678](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18678) | F015 — Tham gia lớp bằng mã — Đã tham gia | 390 × 844 | `(student)/class/join.tsx` | 4 | Yes |
| 2 | [759:18709](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18709) | F016 — Bảng tin lớp — Mặc định · Có bài đăng | 390 × 844 | `(student)/class/[id].tsx` | 12 | Yes |
| 2 | [759:18770](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18770) | F016 — Bảng tin lớp — Đang tải | 390 × 844 | `(student)/class/[id].tsx` | 7 | Yes |
| 2 | [759:18809](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18809) | F016 — Bảng tin lớp — Chưa có bài đăng | 390 × 844 | `(student)/class/[id].tsx` | 7 | Yes |
| 2 | [759:18836](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18836) | F017 — Chi tiết thông báo — Mặc định · Nội dung và bình luận | 390 × 844 | `(student)/class/announcement/[id].tsx` | 2 | Yes |
| 2 | [759:18901](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18901) | F018 — Thành viên lớp — Mặc định | 390 × 844 | `(student)/class/members/[id].tsx` | 3 | Yes |
| 2 | [759:18992](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18992) | F020 — Chi tiết buổi học — Sắp diễn ra · 09:41 | 390 × 844 | `(student)/class/session/[id].tsx` | 2 | Yes |
| 2 | [759:19057](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19057) | F020 — Chi tiết buổi học — Đang diễn ra · 18:10 | 390 × 844 | `(student)/class/session/[id].tsx` | 4 | Yes |
| 2 | [759:19123](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19123) | F020 — Chi tiết buổi học — Đã kết thúc · 19:35 | 390 × 844 | `(student)/class/session/[id].tsx` | 2 | Yes |
| 2 | [759:19190](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19190) | F021 — Tài liệu lớp — Mặc định · Thư mục và tệp | 390 × 844 | `(student)/class/materials/[id].tsx` | 7 | Yes |
| 2 | [759:19265](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19265) | F021 — Tài liệu lớp — Rỗng · Chưa có tài liệu | 390 × 844 | `(student)/class/materials/[id].tsx` | 2 | Yes |
| 2 | [759:19291](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19291) | F022 — Rời lớp (modal) — Mặc định · Xác nhận rời lớp | 390 × 844 | `(student)/class/[id].tsx` | 10 | Yes |
| 2 | [759:19338](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19338) | F015-R — Tham gia lớp — Yêu cầu bị từ chối | 390 × 844 | `(student)/class/join.tsx` | 4 | Yes |
| 2 | [759:19388](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19388) | F014 — Danh sách lớp của tôi — Sau khi rời lớp | 390 × 844 | `(student)/(tabs)/classes.tsx` | 9 | Yes |
| 2 | [759:19430](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19430) | F015-Q — Tham gia lớp — Quét mã QR | 390 × 844 | `(student)/class/join-qr.tsx` | 4 | Yes |
| 3 | [759:17523](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17523) | F023 — Danh sách bài học — Mặc định · Chương và bài học | 390 × 844 | `(student)/lessons/index.tsx` | 12 | Yes |
| 3 | [759:17567](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17567) | F023 — Danh sách bài học — Bài chưa mở · Giảng viên hẹn giờ đăng | 390 × 844 | `(student)/lessons/index.tsx` | 9 | Yes |
| 3 | [759:17611](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17611) | F024 — Video player – dọc — Mặc định · Đang phát | 390 × 844 | `(student)/lessons/video/[id].tsx` | 11 | Yes |
| 3 | [759:17678](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17678) | F024 — Video player – dọc — Đang tải video | 390 × 844 | `(student)/lessons/video/[id].tsx` | 9 | Yes |
| 3 | [759:17737](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17737) | F024 — Video player – dọc — Tạm dừng | 390 × 844 | `(student)/lessons/video/[id].tsx` | 10 | Yes |
| 3 | [759:17796](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17796) | F024 — Video player – dọc — Lỗi · Có thể thử lại | 390 × 844 | `(student)/lessons/video/[id].tsx` | 9 | Yes |
| 3 | [759:17859](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17859) | F025 — Video player – ngang — Hiện điều khiển | 844 × 390 | `(student)/lessons/video-landscape/[id].tsx` | 3 | Yes |
| 3 | [759:17885](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17885) | F025 — Video player – ngang — Ẩn điều khiển · Chạm để hiện | 844 × 390 | `(student)/lessons/video-landscape/[id].tsx` | 1 | Yes |
| 3 | [759:17889](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17889) | F026 — Bài học dạng đọc — Mặc định · Đang đọc | 390 × 844 | `(student)/lessons/reading/[id].tsx` | 2 | Yes |
| 3 | [759:17924](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17924) | F026 — Bài học dạng đọc — Đã học | 390 × 844 | `(student)/lessons/reading/[id].tsx` | 2 | Yes |
| 3 | [759:17962](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-17962) | F027 — Xem PDF / slide — Mặc định · Trang 3 / 12 | 390 × 844 | `(student)/lessons/pdf/[id].tsx` | 2 | Yes |
| 3 | [759:18024](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18024) | F028 — Ghi chú cá nhân — Mặc định · Ghi chú theo mốc thời gian | 390 × 844 | `(student)/lessons/notes/[id].tsx` | 4 | Yes |
| 3 | [759:18057](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18057) | F028 — Ghi chú cá nhân — Rỗng · Chưa có ghi chú | 390 × 844 | `(student)/lessons/notes/[id].tsx` | 3 | Yes |
| 3 | [759:18074](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18074) | F028 — Ghi chú cá nhân — Đang sửa · Ghi chú tại 01:40 | 390 × 844 | `(student)/lessons/notes/[id].tsx` | 3 | Yes |
| 3 | [759:18096](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18096) | F029 — Bài học đã tải (offline) — Mặc định · Đang ngoại tuyến | 390 × 844 | `(student)/lessons/offline.tsx` | 8 | Yes |
| 3 | [759:18150](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18150) | F029 — Bài học đã tải (offline) — Rỗng · Chưa tải bài học | 390 × 844 | `(student)/lessons/offline.tsx` | 7 | Yes |
| 3 | [759:18172](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18172) | F029 — Bài học đã tải (offline) — Đang tải · Có kết nối Wi-Fi | 390 × 844 | `(student)/lessons/offline.tsx` | 7 | Yes |
| 3 | [759:18241](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18241) | F029 — Bài học đã tải — Hết bộ nhớ · Quản lý dung lượng | 390 × 844 | `(student)/lessons/offline.tsx` | 3 | Yes |
| 3 | [759:18297](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18297) | F030 — Hoàn thành bài học — Mặc định · Modal chúc mừng | 390 × 844 | `features/lessons/components/LessonCompleteModal.tsx` | 3 | Yes |
| 3 | [759:18336](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-18336) | F027-E — Xem tài liệu — Lỗi tải PDF | 390 × 844 | `(student)/lessons/pdf/[id].tsx` | 3 | Yes |
| 4 | [759:23577](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23577) | F031 — Danh sách bài tập — Mặc định · Cần làm | 390 × 844 | `(student)/(tabs)/assignments.tsx` | 11 | Yes |
| 4 | [759:23638](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23638) | F031 — Danh sách bài tập — Rỗng · Cần làm | 390 × 844 | `(student)/(tabs)/assignments.tsx` | 7 | Yes |
| 4 | [759:23664](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23664) | F031 — Danh sách bài tập — Rỗng · Đã nộp | 390 × 844 | `(student)/(tabs)/assignments.tsx` | 7 | Yes |
| 4 | [759:23690](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23690) | F031 — Danh sách bài tập — Rỗng · Quá hạn | 390 × 844 | `(student)/(tabs)/assignments.tsx` | 7 | Yes |
| 4 | [759:23716](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23716) | F032 — Chi tiết bài tập tự luận — Chưa nộp | 390 × 844 | `(student)/assignments/essay/[id].tsx` | 3 | Yes |
| 4 | [759:23746](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23746) | F032 — Chi tiết bài tập tự luận — Đã nộp | 390 × 844 | `(student)/assignments/essay/[id].tsx` | 3 | Yes |
| 4 | [759:23782](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23782) | F032 — Chi tiết bài tập tự luận — Trả lại để làm lại | 390 × 844 | `(student)/assignments/essay/[id].tsx` | 3 | Yes |
| 4 | [759:23821](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23821) | F032 — Chi tiết bài tập tự luận — Đã chấm | 390 × 844 | `(student)/assignments/essay/[id].tsx` | 3 | Yes |
| 4 | [759:23860](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23860) | F033 — Soạn bài làm — Đang tải lên | 390 × 844 | `(student)/assignments/compose/[id].tsx` | 6 | Yes |
| 4 | [759:23904](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23904) | F033 — Soạn bài làm — Lỗi · Tệp quá lớn | 390 × 844 | `(student)/assignments/compose/[id].tsx` | 6 | Yes |
| 4 | [759:23951](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23951) | F034 — Chụp ảnh bài làm — Camera · Chụp nhiều trang | 390 × 844 | `(student)/assignments/camera.tsx` | 4 | Yes |
| 4 | [759:23980](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23980) | F034 — Chụp ảnh bài làm — Xem trước các trang · Cắt và xoay | 390 × 844 | `(student)/assignments/camera.tsx` | 4 | Yes |
| 4 | [759:24047](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24047) | F035 — Xác nhận nộp bài (modal) — Đúng hạn · 20:35 ngày 14/10 | 390 × 844 | `(student)/assignments/compose/[id].tsx` | 3 | Yes |
| 4 | [759:24070](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24070) | F035 — Xác nhận nộp bài (modal) — Nộp muộn · 00:35 ngày 15/10 | 390 × 844 | `(student)/assignments/compose/[id].tsx` | 3 | Yes |
| 4 | [759:24093](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24093) | F036 — Nộp bài thành công — Mặc định · Nộp đúng hạn | 390 × 844 | `(student)/assignments/success.tsx` | 4 | Yes |
| 4 | [759:24128](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24128) | F037 — Giới thiệu bài kiểm tra — Đang mở | 390 × 844 | `(student)/assignments/quiz/[id].tsx` | 4 | Yes |
| 4 | [759:24159](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24159) | F037 — Giới thiệu bài kiểm tra — Chưa mở | 390 × 844 | `(student)/assignments/quiz/[id].tsx` | 3 | Yes |
| 4 | [759:24190](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24190) | F037 — Giới thiệu bài kiểm tra — Đã đóng | 390 × 844 | `(student)/assignments/quiz/[id].tsx` | 3 | Yes |
| 4 | [759:24221](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24221) | F038 — Câu hỏi 1 đáp án — Chưa chọn | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 6 | Yes |
| 4 | [759:24268](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24268) | F038 — Câu hỏi 1 đáp án — Đã chọn | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 5 | Yes |
| 4 | [759:24315](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24315) | F038 — Câu hỏi 1 đáp án — Sắp hết giờ | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 5 | Yes |
| 4 | [759:24364](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24364) | F039 — Câu hỏi nhiều đáp án — Chưa chọn | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 7 | Yes |
| 4 | [759:24409](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24409) | F039 — Câu hỏi nhiều đáp án — Đã chọn | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 6 | Yes |
| 4 | [759:24454](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24454) | F039 — Câu hỏi nhiều đáp án — Sắp hết giờ | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 6 | Yes |
| 4 | [759:24501](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24501) | F040 — Câu điền từ / tự luận ngắn — Đã điền | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 5 | Yes |
| 4 | [759:24537](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24537) | F040 — Câu điền từ / tự luận ngắn — Chưa điền | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 6 | Yes |
| 4 | [759:24573](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24573) | F041 — Danh sách câu hỏi — Mặc định · 18/20 câu đã làm | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 4 | Yes |
| 4 | [759:24647](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24647) | F042 — Xác nhận nộp bài kiểm tra — Xác nhận · Còn câu chưa làm | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 4 | Yes |
| 4 | [759:24674](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24674) | F042 — Xác nhận nộp bài kiểm tra — Hết giờ · Tự động nộp | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 3 | Yes |
| 4 | [759:24699](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24699) | F043 — Kết quả bài kiểm tra — Có điểm ngay | 390 × 844 | `(student)/assignments/quiz/result/[id].tsx` | 4 | Yes |
| 4 | [759:24730](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24730) | F043 — Kết quả bài kiểm tra — Chờ GV công bố | 390 × 844 | `(student)/assignments/quiz/result/[id].tsx` | 4 | Yes |
| 4 | [759:24753](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24753) | F044 — Xem lại bài & nhận xét — Mặc định · Đáp án và giải thích | 390 × 844 | `(student)/assignments/quiz/review/[id].tsx` | 3 | Yes |
| 4 | [759:24793](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24793) | F033-D — Soạn bài làm — Bản nháp | 390 × 844 | `(student)/assignments/compose/[id].tsx` | 4 | Yes |
| 4 | [759:24821](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24821) | F038-R — Bài kiểm tra — Mất kết nối | 390 × 844 | `(student)/assignments/quiz/take/[id].tsx` | 3 | Yes |
| 5 | [759:24898](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24898) | F045 — Bảng điểm tổng — Mặc định · Đã có điểm | 390 × 844 | `(student)/grades/index.tsx` | 13 | Yes |
| 5 | [759:24940](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24940) | F045 — Bảng điểm tổng — Chưa có điểm | 390 × 844 | `(student)/grades/index.tsx` | 9 | Yes |
| 5 | [759:24959](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-24959) | F046 — Chi tiết điểm một lớp — Mặc định | 390 × 844 | `(student)/grades/[id].tsx` | 5 | Yes |
| 5 | [759:25024](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25024) | F047 — Tiến độ học tập — Mặc định | 390 × 844 | `(student)/grades/progress.tsx` | 8 | Yes |
| 5 | [759:25091](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25091) | F048 — Điểm danh của tôi — Mặc định · Tháng 10/2026 | 390 × 844 | `(student)/grades/attendance.tsx` | 5 | Yes |
| 5 | [759:25233](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25233) | F049 — Gửi đơn xin nghỉ — Soạn đơn xin nghỉ | 390 × 844 | `(student)/grades/leave-request.tsx` | 3 | Yes |
| 5 | [759:25261](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25261) | F049 — Gửi đơn xin nghỉ — Chờ duyệt | 390 × 844 | `(student)/grades/leave-request.tsx` | 6 | Yes |
| 5 | [759:25301](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25301) | F049 — Gửi đơn xin nghỉ — Đã duyệt | 390 × 844 | `(student)/grades/leave-request.tsx` | 3 | Yes |
| 5 | [759:25340](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25340) | F049 — Gửi đơn xin nghỉ — Từ chối | 390 × 844 | `(student)/grades/leave-request.tsx` | 4 | Yes |
| 5 | [759:25380](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25380) | F050 — Huy hiệu & thành tích — Mặc định · Bộ sưu tập | 390 × 844 | `(student)/grades/badges.tsx` | 9 | Yes |
| 5 | [759:25446](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25446) | F050 — Huy hiệu & thành tích — Nhận huy hiệu mới | 390 × 844 | `(student)/grades/badges.tsx` | 4 | Yes |
| 5 | [759:25473](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-25473) | F049-C — Đơn xin nghỉ — Xác nhận huỷ | 390 × 844 | `(student)/grades/leave-request.tsx` | 4 | Yes |
| 6 | [759:26473](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26473) | F051 — Trang chủ giảng viên — Mặc định | 390 × 844 | `(lecturer)/(tabs)/index.tsx` | 10 | Yes |
| 6 | [759:26532](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26532) | F051 — Trang chủ giảng viên — Trống | 390 × 844 | `(lecturer)/(tabs)/index.tsx` | 7 | Yes |
| 6 | [759:26549](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26549) | F051 — Trang chủ giảng viên — Đang tải | 390 × 844 | `(lecturer)/(tabs)/index.tsx` | 7 | Yes |
| 6 | [759:26566](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26566) | F052 — Danh sách lớp giảng viên — Mặc định | 390 × 844 | `(lecturer)/(tabs)/classes.tsx` | 6 | Yes |
| 6 | [759:26634](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26634) | F052 — Danh sách lớp giảng viên — Đã lưu trữ | 390 × 844 | `(lecturer)/(tabs)/classes.tsx` | 7 | Yes |
| 6 | [759:26676](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26676) | F052 — Danh sách lớp giảng viên — Trống | 390 × 844 | `(lecturer)/(tabs)/classes.tsx` | 7 | Yes |
| 6 | [759:26707](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26707) | F053 — Tạo lớp học — Mặc định | 390 × 844 | `(lecturer)/class/create.tsx` | 3 | Yes |
| 6 | [759:26740](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26740) | F053 — Tạo lớp học — Lỗi dữ liệu | 390 × 844 | `(lecturer)/class/create.tsx` | 3 | Yes |
| 6 | [759:26777](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26777) | F054 — Tạo lớp thành công — Mặc định | 390 × 865 | `(lecturer)/class/create-success.tsx` | 9 | Yes |
| 6 | [759:26808](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26808) | F055 — Bảng tin lớp giảng viên — Mặc định | 390 × 844 | `(lecturer)/class/[id].tsx` | 20 | Yes |
| 6 | [759:26884](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26884) | F056 — Quản lý sinh viên — Mặc định | 390 × 844 | `(lecturer)/class/students/[id].tsx` | 9 | Yes |
| 6 | [759:26956](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-26956) | F056 — Quản lý sinh viên — Chờ duyệt | 390 × 844 | `(lecturer)/class/students/[id].tsx` | 9 | Yes |
| 6 | [759:27023](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27023) | F057 — Thêm sinh viên — Mặc định | 390 × 844 | `(lecturer)/class/add-students/[id].tsx` | 3 | Yes |
| 6 | [759:27075](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27075) | F057 — Thêm sinh viên — Lỗi danh sách nhập | 390 × 844 | `(lecturer)/class/add-students/[id].tsx` | 3 | Yes |
| 6 | [759:27141](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27141) | F058 — Hồ sơ sinh viên trong lớp — Mặc định | 390 × 844 | `(lecturer)/class/student-profile/[id].tsx` | 9 | Yes |
| 6 | [759:27172](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27172) | F059 — Điểm danh lớp — Mặc định | 390 × 844 | `(lecturer)/class/attendance/[id].tsx` | 5 | Yes |
| 6 | [759:27333](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27333) | F059 — Điểm danh lớp — Đã lưu | 390 × 844 | `(lecturer)/class/attendance/[id].tsx` | 2 | Yes |
| 6 | [759:27495](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27495) | F059 — Điểm danh lớp — Chưa lưu | 390 × 844 | `(lecturer)/class/attendance/[id].tsx` | 3 | Yes |
| 6 | [759:27657](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27657) | F060 — Lịch sử điểm danh — Mặc định | 390 × 844 | `(lecturer)/class/attendance-history/[id].tsx` | 6 | Yes |
| 6 | [759:27715](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27715) | F061 — Duyệt đơn xin nghỉ — Mặc định | 390 × 844 | `(lecturer)/class/leave-approvals.tsx` | 12 | Yes |
| 6 | [759:27799](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27799) | F061 — Duyệt đơn xin nghỉ — Trống | 390 × 844 | `(lecturer)/class/leave-approvals.tsx` | 6 | Yes |
| 6 | [759:27834](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27834) | F062 — Đăng thông báo — Mặc định | 390 × 844 | `(lecturer)/class/post-announcement/[id].tsx` | 3 | Yes |
| 6 | [759:27868](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27868) | F062 — Đăng thông báo — Thiết lập hẹn giờ | 390 × 844 | `(lecturer)/class/post-announcement/[id].tsx` | 2 | Yes |
| 6 | [759:27908](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27908) | F055-S — Cài đặt lớp học | 390 × 844 | `(lecturer)/class/settings/[id].tsx` | 5 | Yes |
| 6 | [759:27947](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-27947) | F055-A — Lưu trữ lớp — Xác nhận | 390 × 844 | `(lecturer)/class/settings/[id].tsx` | 6 | Yes |
| 6 | [759:28014](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28014) | F061 — Duyệt đơn xin nghỉ — Đã duyệt 1 đơn | 390 × 844 | `(lecturer)/class/leave-approvals.tsx` | 10 | Yes |
| 7 | [759:21457](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21457) | F063 — Quản lý bài giảng — Mặc định · Có bài giảng | 390 × 844 | `(lecturer)/lessons/manage.tsx` | 15 | Yes |
| 7 | [759:21555](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21555) | F063 — Quản lý bài giảng — Rỗng · Chưa tạo bài giảng | 390 × 844 | `(lecturer)/lessons/manage.tsx` | 9 | Yes |
| 7 | [759:21603](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21603) | F064 — Tạo bài giảng — Nháp · Đã lưu | 390 × 844 | `(lecturer)/lessons/create.tsx` | 7 | Yes |
| 7 | [759:21647](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21647) | F064 — Tạo bài giảng — Đang lưu · Tự động lưu thay đổi | 390 × 844 | `(lecturer)/lessons/create.tsx` | 4 | Yes |
| 7 | [759:21685](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21685) | F065 — Đang tải — Đang tải · 64% | 390 × 844 | `(lecturer)/lessons/upload.tsx` | 4 | Yes |
| 7 | [759:21722](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21722) | F065 — Lỗi tải lên — Lỗi tải lên · Mất kết nối | 390 × 844 | `(lecturer)/lessons/upload.tsx` | 3 | Yes |
| 7 | [759:21759](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21759) | F065 — Hoàn tất — Hoàn tất · Sẵn sàng sử dụng | 390 × 844 | `(lecturer)/lessons/upload.tsx` | 3 | Yes |
| 7 | [759:21797](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21797) | F066 — Đăng và hẹn giờ — Mặc định · Chọn nhiều nhóm, hẹn giờ | 390 × 844 | `(lecturer)/lessons/publish.tsx` | 3 | Yes |
| 7 | [759:21836](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21836) | F067 — Xem trước như sinh viên — Mặc định · Xem trước bản nháp | 390 × 844 | `(lecturer)/lessons/preview.tsx` | 4 | Yes |
| 7 | [759:21875](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21875) | F068 — Thư viện tài liệu — Mặc định · Đã chọn 1 tệp | 390 × 844 | `(lecturer)/lessons/library.tsx` | 9 | Yes |
| 7 | [759:21952](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21952) | F068 — Thư viện tài liệu — Rỗng · Chưa tải tài liệu | 390 × 844 | `(lecturer)/lessons/library.tsx` | 8 | Yes |
| 7 | [759:21991](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21991) | F066-S — Đăng bài giảng thành công | 390 × 844 | `(lecturer)/lessons/publish.tsx` | 3 | Yes |
| 7 | [759:22022](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22022) | F068-D — Chi tiết tài liệu | 390 × 844 | `(lecturer)/lessons/library.tsx` | 2 | Yes |
| 8 | [759:19693](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19693) | F069 — Danh sách bài đã giao — Mặc định · Có dữ liệu | 390 × 844 | `(lecturer)/assignments/list.tsx` | 11 | Yes |
| 8 | [759:19789](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19789) | F069 — Danh sách bài đã giao — Rỗng · Chưa giao bài | 390 × 844 | `(lecturer)/assignments/list.tsx` | 9 | Yes |
| 8 | [759:19839](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19839) | F070 — Chọn loại bài — Mặc định · Bottom sheet | 390 × 844 | `(lecturer)/assignments/list.tsx` | 9 | Yes |
| 8 | [759:19924](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19924) | F071 — Tạo bài tập tự luận — Nháp · Đã lưu lúc 09:40 | 390 × 844 | `(lecturer)/assignments/create-essay.tsx` | 4 | Yes |
| 8 | [759:19958](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19958) | F071 — Tạo bài tập tự luận — Lỗi · Thiếu trường bắt buộc | 390 × 844 | `(lecturer)/assignments/create-essay.tsx` | 4 | Yes |
| 8 | [759:19996](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-19996) | F072 — Thiết lập bài kiểm tra — Mặc định | 390 × 844 | `(lecturer)/assignments/quiz-setup.tsx` | 3 | Yes |
| 8 | [759:20028](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20028) | F073 — Soạn câu hỏi — Đang sửa · Câu 4 | 390 × 844 | `(lecturer)/assignments/quiz-questions.tsx` | 4 | Yes |
| 8 | [759:20085](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20085) | F074 — Ngân hàng câu hỏi — Mặc định · Có dữ liệu | 390 × 844 | `(lecturer)/assignments/question-bank.tsx` | 4 | Yes |
| 8 | [759:20147](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20147) | F074 — Ngân hàng câu hỏi — Rỗng · Chưa có câu hỏi | 390 × 844 | `(lecturer)/assignments/question-bank.tsx` | 2 | Yes |
| 8 | [759:20178](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20178) | F074 — Ngân hàng câu hỏi — Đã chọn · 3 câu hỏi | 390 × 844 | `(lecturer)/assignments/question-bank.tsx` | 2 | Yes |
| 8 | [759:20243](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20243) | F075 — Giao bài — Mặc định · Chọn nhiều lớp | 390 × 844 | `(lecturer)/assignments/assign.tsx` | 3 | Yes |
| 8 | [759:20291](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20291) | F075 — Giao bài — Lỗi · Hạn nộp trước ngày mở | 390 × 844 | `(lecturer)/assignments/assign.tsx` | 3 | Yes |
| 8 | [759:20339](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20339) | F076 — Theo dõi nộp bài — Mặc định · Tab Chưa nộp | 390 × 844 | `(lecturer)/assignments/tracking/[id].tsx` | 10 | Yes |
| 8 | [759:20463](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20463) | F077 — Hàng đợi chấm bài — Mặc định · 20 bài chờ chấm | 390 × 844 | `(lecturer)/(tabs)/grading.tsx` | 8 | Yes |
| 8 | [759:20552](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20552) | F077 — Hàng đợi chấm bài — Rỗng · Sau khi chấm hết | 390 × 844 | `(lecturer)/(tabs)/grading.tsx` | 8 | Yes |
| 8 | [759:20599](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20599) | F078 — Chấm bài tự luận — Đang chấm · Điểm chưa lưu | 390 × 844 | `(lecturer)/assignments/grade/[id].tsx` | 4 | Yes |
| 8 | [759:20716](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20716) | F078 — Chấm bài tự luận — Đã chấm · Đã lưu, chưa trả | 390 × 844 | `(lecturer)/assignments/grade/[id].tsx` | 4 | Yes |
| 8 | [759:20837](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20837) | F079 — Nhận xét & trả bài — Mặc định · Trả nhiều bài | 390 × 844 | `(lecturer)/assignments/return.tsx` | 2 | Yes |
| 8 | [759:20900](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-20900) | F080 — Kết quả bài kiểm tra — Chưa công bố · Chỉ giảng viên xem | 390 × 844 | `(lecturer)/assignments/quiz-result/[id].tsx` | 5 | Yes |
| 8 | [759:21001](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21001) | F080 — Kết quả bài kiểm tra — Đã công bố · Sinh viên thấy kết quả | 390 × 844 | `(lecturer)/assignments/quiz-result/[id].tsx` | 2 | Yes |
| 8 | [759:21101](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21101) | F081 — Phân tích câu hỏi — Mặc định · 40 lượt làm | 390 × 844 | `(lecturer)/assignments/question-analysis/[id].tsx` | 2 | Yes |
| 8 | [759:21209](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21209) | F082 — Sổ điểm lớp — Mặc định · Ô trống & ô nộp muộn | 390 × 844 | `(lecturer)/assignments/gradebook/[id].tsx` | 3 | Yes |
| 8 | [759:21366](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21366) | F075-S — Giao bài thành công | 390 × 844 | `(lecturer)/assignments/assign.tsx` | 3 | Yes |
| 8 | [759:21401](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-21401) | F079-S — Trả bài thành công | 390 × 844 | `(lecturer)/assignments/return.tsx` | 3 | Yes |
| 9 | [759:23138](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23138) | F083 — Tổng quan lớp học — Mặc định | 390 × 844 | `(lecturer)/reports/[id].tsx` | 9 | Yes |
| 9 | [759:23196](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23196) | F083 — Tổng quan lớp học — Chọn khoảng thời gian | 390 × 844 | `(lecturer)/reports/[id].tsx` | 8 | Yes |
| 9 | [759:23257](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23257) | F084 — Báo cáo sinh viên — Mặc định | 390 × 844 | `(lecturer)/reports/student/[id].tsx` | 7 | Yes |
| 9 | [759:23321](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23321) | F085 — Sinh viên cần quan tâm — Mặc định | 390 × 844 | `(lecturer)/reports/at-risk/[id].tsx` | 7 | Yes |
| 9 | [759:23405](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23405) | F085 — Sinh viên cần quan tâm — Trống | 390 × 844 | `(lecturer)/reports/at-risk/[id].tsx` | 6 | Yes |
| 9 | [759:23446](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23446) | F086 — Xuất báo cáo — Mặc định | 390 × 844 | `(lecturer)/reports/export/[id].tsx` | 2 | Yes |
| 9 | [759:23473](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23473) | F086 — Xuất báo cáo — Đang xuất | 390 × 844 | `(lecturer)/reports/export/[id].tsx` | 2 | Yes |
| 9 | [759:23503](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23503) | F086 — Xuất báo cáo — Hoàn tất | 390 × 844 | `(lecturer)/reports/export/[id].tsx` | 1 | Yes |
| 9 | [759:23540](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23540) | F086-E — Xuất báo cáo — Thất bại | 390 × 844 | `(lecturer)/reports/export/[id].tsx` | 3 | Yes |
| 10 | [759:22075](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22075) | F087 — Tin nhắn — Danh sách (GV) | 390 × 844 | `(lecturer)/(tabs)/messages.tsx` | 8 | Yes |
| 10 | [759:22152](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22152) | F087 — Tin nhắn — Trống (GV) | 390 × 844 | `(lecturer)/(tabs)/messages.tsx` | 5 | Yes |
| 10 | [759:22181](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22181) | F087 — Tin nhắn — Danh sách (HS) | 390 × 844 | `(student)/(tabs)/messages.tsx` | 6 | Yes |
| 10 | [759:22235](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22235) | F088 — Chat 1-1 — Mặc định (GV) | 390 × 844 | `(shared)/chat/[id].tsx` | 5 | Yes |
| 10 | [759:22257](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22257) | F088 — Chat 1-1 — Đang nhập (GV) | 390 × 844 | `(shared)/chat/[id].tsx` | 3 | Yes |
| 10 | [759:22280](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22280) | F088 — Chat 1-1 — Lỗi gửi (GV) | 390 × 844 | `(shared)/chat/[id].tsx` | 3 | Yes |
| 10 | [759:22302](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22302) | F088 — Chat 1-1 — Mặc định (HS) | 390 × 844 | `(shared)/chat/[id].tsx` | 1 | Yes |
| 10 | [759:22324](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22324) | F089 — Chat nhóm — Mặc định (GV) | 390 × 844 | `(shared)/chat/group/[id].tsx` | 2 | Yes |
| 10 | [759:22353](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22353) | F089 — Chat nhóm — Chat tắt (GV) | 390 × 844 | `(shared)/chat/group/[id].tsx` | 2 | Yes |
| 10 | [759:22385](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22385) | F089 — Chat nhóm — Mặc định (HS) | 390 × 844 | `(shared)/chat/group/[id].tsx` | 1 | Yes |
| 10 | [759:22410](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22410) | F090 — Hỏi đáp bài học — Danh sách (GV) | 390 × 844 | `(shared)/qa/list.tsx` | 6 | Yes |
| 10 | [759:22481](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22481) | F090 — Hỏi đáp bài học — Trống (GV) | 390 × 844 | `(shared)/qa/list.tsx` | 5 | Yes |
| 10 | [759:22515](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22515) | F090 — Hỏi đáp bài học — Danh sách (HS) | 390 × 844 | `(shared)/qa/list.tsx` | 7 | Yes |
| 10 | [759:22588](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22588) | F091 — Chi tiết câu hỏi — Mặc định (GV) | 390 × 844 | `(shared)/qa/[id].tsx` | 7 | Yes |
| 10 | [759:22647](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22647) | F091 — Chi tiết câu hỏi — Mặc định (HS) | 390 × 844 | `(shared)/qa/[id].tsx` | 6 | Yes |
| 10 | [759:22705](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22705) | F092 — Lịch — Có sự kiện (GV) | 390 × 844 | `(shared)/calendar/month.tsx` | 9 | Yes |
| 10 | [759:22751](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22751) | F092 — Lịch — Ngày trống (GV) | 390 × 844 | `(shared)/calendar/month.tsx` | 7 | Yes |
| 10 | [759:22785](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22785) | F092 — Lịch — Có sự kiện (HS) | 390 × 844 | `(shared)/calendar/month.tsx` | 8 | Yes |
| 10 | [759:22821](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22821) | F088-D — Xác nhận xoá tin nhắn | 390 × 844 | `(shared)/chat/[id].tsx` | 6 | Yes |
| 10 | [759:22837](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22837) | F088-N — Nhận tin nhắn mới | 390 × 844 | `(shared)/chat/[id].tsx` | 3 | Yes |
| 10 | [759:22855](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22855) | F090-N — Đặt câu hỏi mới | 390 × 844 | `(shared)/qa/new.tsx` | 3 | Yes |
| 10 | [759:22897](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22897) | F092-N — Tạo sự kiện lịch | 390 × 844 | `(shared)/calendar/create.tsx` | 2 | Yes |
| 10 | [759:22926](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22926) | F092-D — Chi tiết sự kiện lịch | 390 × 844 | `(shared)/calendar/[id].tsx` | 3 | Yes |
| 10 | [759:22964](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-22964) | F092-W — Lịch tuần — Có buổi học (HS) | 390 × 844 | `(shared)/calendar/week.tsx` | 9 | Yes |
| 10 | [759:23043](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-23043) | F092-W — Lịch tuần — Ngày trống (HS) | 390 × 844 | `(shared)/calendar/week.tsx` | 8 | Yes |
| 11 | [759:28099](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28099) | F094 — Tài khoản — Mặc định | 390 × 844 | `(student)/(tabs)/profile.tsx` | 18 | Yes |
| 11 | [759:28133](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28133) | F095 — Chỉnh sửa hồ sơ — Mặc định | 390 × 844 | `(shared)/edit-profile.tsx` | 3 | Yes |
| 11 | [759:28161](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28161) | F097 — Cài đặt — Mặc định | 390 × 844 | `(shared)/settings.tsx` | 4 | Yes |
| 11 | [759:28184](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28184) | F098 — Cài đặt thông báo — Mặc định | 390 × 844 | `(shared)/notification-settings.tsx` | 2 | Yes |
| 11 | [759:28205](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28205) | F099 — Bảo mật tài khoản — Mặc định | 390 × 844 | `(shared)/security.tsx` | 4 | Yes |
| 11 | [759:28232](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28232) | F100 — Trợ giúp và hỗ trợ — Mặc định | 390 × 844 | `(shared)/help.tsx` | 3 | Yes |
| 11 | [759:28254](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28254) | F093 — Hộp thông báo hệ thống | 390 × 844 | `(shared)/notifications.tsx` | 5 | Yes |
| 11 | [759:28272](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28272) | F101 — Tài khoản giảng viên | 390 × 844 | `(lecturer)/(tabs)/profile.tsx` | 14 | Yes |
| 11 | [759:28294](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28294) | F102 — Đổi mật khẩu | 390 × 844 | `(shared)/change-password.tsx` | 3 | Yes |
| 11 | [759:28308](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28308) | F103 — Xác nhận đăng xuất | 390 × 844 | `(student)/(tabs)/profile.tsx + (lecturer)/(tabs)/profile.tsx` | 2 | Yes |
| 11 | [759:28313](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28313) | F104 — Xác nhận xóa tài khoản | 390 × 844 | `(shared)/security.tsx` | 2 | Yes |
| 11 | [759:28318](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28318) | F105 — Form liên hệ hỗ trợ | 390 × 844 | `(shared)/support-form.tsx` | 3 | Yes |
| 11 | [759:28331](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28331) | F106 — Xác nhận chưa lưu hồ sơ | 390 × 844 | `(shared)/edit-profile.tsx` | 2 | Yes |
| 11 | [759:28351](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28351) | F095 — Chỉnh sửa hồ sơ — Đã thay đổi | 390 × 844 | `(shared)/edit-profile.tsx` | 4 | Yes |
| Toast | [759:28380](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28380) | TOAST — copy | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Yes |
| Toast | [759:28383](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28383) | TOAST — share | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28386](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28386) | TOAST — remind | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28389](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28389) | TOAST — excel | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Yes |
| Toast | [759:28392](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28392) | TOAST — pdf | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28395](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28395) | TOAST — lock | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28398](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28398) | TOAST — resend | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28401](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28401) | TOAST — comment | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28404](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28404) | TOAST — cache | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28407](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28407) | TOAST — correct | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Yes |
| Toast | [759:28410](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28410) | TOAST — saveq | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |
| Toast | [759:28413](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28413) | TOAST — link | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Yes |
| Toast | [759:28416](https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=759-28416) | TOAST — required | 350 × 46 | `components/ui/ToastHost.tsx` | 2 | Pending |

### Quiz and account pass

36 live pairs at matching dimensions, including F039, F040, F041 and F043. The 3-question test does not match the 20-question layout. First changed-pixel fractions for these four were 12.24%, 12.59%, 28.71% and 12.89%. F094 and F101 measured 5.08% and 7.93%. Account avatars, school and unread counts differ. System chrome, illustrations, text metrics, timer and server content are included. The Android F025 end and replay captures verified playback controls on the emulator, separately from visual comparisons. Screenshots of F037-open, F038, F042, F043-released and F044 have no available equivalent Figma PNG.

### First-launch and deterministic fixture pass

The local reviewer is backend/.local/phase14/comparisons/index.html. Generate it with python scripts/compare-figma.py after running node scripts/web-smoke.cjs with NETHOC_SCREENSHOTS set to backend/.local/phase14/live and then node scripts/visual-fixtures.cjs. Both use the exported web app on port 8081 and the local test API on port 3049. The comparison reads the original source renders in backend/.local/phase14/figma. It gives the isolated fixture priority when both sets contain a state. The report distinguishes missing source, missing app image and compared states. The 68 pairs include 34 onboarding variants. Differences include the student role restriction, absent Google OAuth, twelve-character minimum, browser text rasterization, overlay colors, current dates and test data. The new fixture resolves the pending-request card interference in F014. F039 answer positions now align, while the timer and fonts differ. F041 now has the full 20 cells with flags on 4 and 9 and unanswered 12 and 19. F006 and F009 step two still need corrections.

### School and calendar regression pass

73 browser-to-source comparisons. Module 1 has 39/40, module 2 has 13/24, module 3 has 5/20, module 4 has 8/34, module 6 has 1/26, module 8 has 1/24, module 9 has 3/9, module 10 has 1/25, and module 11 has 2/14. Module 5, module 7 and standalone toast comparisons remain open. These are comparison counts only.

F006 now has separate directory selection, unmatched, loading, initial, manual and confirmation states. A request held until browser capture verified the loader against real responses. F006-empty changed from 11.19% to 4.24%, F006-loading from 10.25% to 3.82% and F009-2 from 9.90% to 4.30% after correcting disabled styling and stale validation feedback. The lecturer comparison is 19.28%. Its three cards match the school names but the database sorts the selected school third instead of first. Keep the directory order stable during selection. The student smoke uses Demo School. F011 camera permission denial requires a native permission run, separate from browser file selection. Google login and mail-provider handoff still need real credentials. Native system chrome, avatar imagery and typography remain visible differences. Module 1 visual sign-off is open.

The calendar smoke exposed a first-page limit. A subsequent browser run confirmed navigation through a populated month and retrieval of the newly saved event after reload. The full F089–F092 calendar layouts remain open.

### Module 2 comparison pass

All 24 variants now have a matching-size browser pair (84 total). Rebuild the ignored evidence with the two scripts above. Use metrics.csv to tell the isolated fixtures from the two-user smoke run. Review status remains open.

| Frames | Original and regression | Current API path and interaction | Evidence and remaining work |
|---|---|---|---|
| F013 (3) | Single blue header across all states in the earlier implementation | /home, branded loading screen, dismissible join tip and empty state, scheduled session row and profile photo | All three captured. Timing, avatar, course work and current day vary. Daily study duration is unavailable. Resume position is not time spent. |
| F014 (4) | Generic list lost separate archive and leave state | Active, archived, no classes and post-leave route. Leaving updates real membership, resets the board and preserves prior progress | Four captured, including three to two active classes. After-leave difference fell from 23.23% to 14.27%. First alternate cover is unavailable in the original asset directory. |
| F015 (6) | Preview and approval states reduced, simulated QR in old frontend | Enter code, validate, request approval, rejoin active class, rejection with anchored retry actions, scanner and return with partial code intact | All six captured. Web uses a guide redrawn from the Figma grid and manual entry. 14.24% to 2.91% for F015-Q. Device scan needs optical verification. The legacy fixture code has eight characters. |
| F016–F018 (5) | Combined text and comment cards, generic board loading | Real board loader, member list, pinned detail, reminder, uploaded files, ordered comments and submit action | Five captured. Instructor upload opened in student PDF frame. System chrome, comment tab copy below the visible reference and variable text differ. |
| F020 (3) | Demo time switch and hardcoded lesson data | Clock-driven upcoming, live and ended, validated meeting URL, agenda and private material. No external meeting opened | Three captured. 6.42%, 7.27%, 6.88% changed after fixture correction. Synthetic times, file sizes and icon rendering differ. Live meeting headcount is unavailable. |
| F021–F022 (3) | Materials and leave previously shared generic views | Filter and download scoped files, cancel or confirm leave | Three captured. Browser and API evidence cover file bytes and revocation. Different document names, backdrop and typography remain. |

The external gates are the original first post-leave cover asset, optical QR, iOS system behavior and a real meeting provider. None of the comparison counts indicates visual approval.


### Module 3 comparison pass

The test database has 24 lessons, six completions, two private timestamped notes, a 720-second test clip, an uploaded 12-page PDF and the original lesson-thumb illustration uploaded as JPEG. The reading, video and PDF use the signed-in student's file tickets. The PDF pages and the study records are test fixtures only. Current web export and both Chrome suites passed. The comparison report has 93 pairs overall. Module 3 has 14 of 20 frames paired, with 15 reference PNGs available.

| Frames | Observed regression and restored behavior | Evidence and remaining differences |
|---|---|---|
| F023 | Catalog now has the chapter accordion and bottom tabs. A scheduled row shows the unlock time, a generic title and no file or route. Both totals include scheduled lessons. | Two comparisons, 7.51% and 7.64% changed. Chapter 1 has five unique lessons instead of the inconsistent 6/6 plus lesson 06 in chapter 2. Grades still count published lessons only. |
| F024 | Portrait video with actual playback, timestamp, speed, controls, loading and recovery. The player previously stopped on a component render. It now pauses on focus loss. | Four comparisons. Loading and retry differ by 9.03% and 7.75%. Playback and pause differ by 23.24% and 23.10%. Real resolution, player shading and media differ. No assumed HD quality. |
| F025 | Separate landscape controls and new shared ticket handling. The two-second test uses a different clip from portrait. | Two comparisons. Color bars differ by 99.48% and 99.99%. No source video, transcript or selectable tracks to match the design. The comparison supplies no pixel approval. |
| F026 | Adjustable reading text, first private image, caption, callout, saved badge and reload. | Two comparisons, 17.98% and 20.11%. The image comes from the original file. Its crop, text and duration metadata differ. |
| F027 and F027-E | Local PDF rendering replaces the generic lesson view. Files load with scoped tickets. The reader has zoom, page limits, preceding and following page, error and retry. | Page 3 compared at 9.02% changed. File size reflects the uploaded PDF. Error captured after aborting one raw request, followed by successful retry. Missing error reference. |
| F028 | Dedicated list and editor, add, update, cancel, delete and jump from 01:40 to 05:20. | Two comparisons, 8.43% and 8.66%. Saved note length and cursor differ. Empty capture has no reference PNG. |
| F029 | Empty catalog, real in-flight byte counters, cancellation, Wi-Fi detection, low storage and offline cache. | Empty state compared at 5.42%. Web explains mobile storage. Active transfer reference awaits native comparison. No source PNG for offline and full storage. |
| F030 | Completion modal only after persisted success. Stay, next lesson where available and back to list remain distinct. | Captured in the browser. Original PNG unavailable. No fabricated learning time. |

Additional NetHocQA captures under backend/.local/phase14/live are F023-android, F024-android-ready, F024-android-playing, F027-android, F029-android-saved, F029-android-list, F029-android-at and logout-after-download. These are 1080 × 2400 runtime evidence, outside the 390 × 844 browser comparison set. PDF rendered page 3/12. The downloaded file played with the test API connection removed. Signing out removed the user download folder.

## Module 4 · assignment catalog, essays and quizzes

The module has 34 Figma variants. Twelve source PNGs are available locally. The browser gallery also lists the app captures without a reference. The source PNG column in the frame inventory describes retrieval only. No percentage below means that a screen has received visual approval.

| Frames | Restored interaction and review | Remaining limits |
|---|---|---|
| F031 | The filter opens a class sheet. Selecting a class or tab resets pagination. Today counts, deadlines, badges and tab totals come from the student's own eligible records. | Dynamic dates, typography and the fixture's second title differ. |
| F032 | Four views for work awaiting submission, submitted, returned or graded. Sealed files no longer expose edit or delete actions. | Material supplied in the Figma assignment description has no live equivalent in the tested assignment. The authoring screen still needs supporting documents. |
| F033–F035 | Save, reload, remove, choose a file, reject oversized input, use the camera, preview, rotate, crop and review before submission. Back from review returns to the draft. | PDF, JPEG and PNG are supported. DOCX from the Figma hint is outside the upload allowlist. Crop trims a fixed inset. The camera shows the actual device stream. Virtual camera evidence does not cover physical sensors or native denials. |
| F036 | Reconstructed a missing illustration as an SVG from the visible geometry. Restored the receipt, word count, file sizes, catalog action, and withdrawal to a draft. | Multiple real files change receipt height. No fabricated PDF page counts. Only the owner of the latest ungraded sealed submission can withdraw before the deadline. |
| F037–F041 | Separate open, future and closed introductions. Hints and released explanations are separate. The browser exercises all three question types, marked questions, the 20-item index and a connection loss with successful retry. | No invented passing threshold. Flags are local to the attempt view and unsynced changes stay in memory. |
| F042–F044 | Confirmation with unanswered count, return to editing, automatic deadline submission, waiting for release, released result and review. A test checks the database after the deadline. | The estimated publication date in Figma is unavailable. The server controls the score, answers and release. |

Module 4 evidence on 2026-12-16 · All 34 variants have mapped 390 × 844 browser captures. Twelve have an original source PNG. Changed pixels above 18/255 measured F031 6.84%, F032 sent 15.39%, F033 draft 7.71%, F034 53.27%, F035 late 12.46%, F036 6.36%, F037 closed 16.87%, F038 urgent 10.98%, F039 5.23%, F040 6.46%, F041 6.87%, F043 12.18%. The camera image differs by design of the test fixture. The other 22 module 4 states require source renders. Follow up on physical camera behavior, F032 assignment materials and the above discrepancies. The next route pair is F048 and F049, including the three available leave references. The local review gallery at backend/.local/phase14/comparisons/index.html includes measured pairs and separates app-only evidence.

## Module 5 · F048 and F049 · December 16

After connector recovery the first inventory refresh measured 220 available renders, 129 mapped app captures and 120 pairs. The earlier 129-render figures are historical. Module 5 has all 12 reference PNGs. The six attendance and leave frames have been compared at 390 × 844. The previous generic screen is no longer used by the two student routes.

| Source | Browser check and changes | Changed pixels |
|---|---|---|
| 759:25091 | October, previous and next month, 12 prior meetings, 8 present, date selection and updated excused count. Matched the 12 px internal gaps and two-column summary. | 5.24% |
| 759:25233 | Student class and session, reason entry and private proof. | 5.13% |
| 759:25261 | Pending status and proof readback. | 6.48% |
| 759:25301 | Lecturer approval followed by student reload and attendance refresh. | 8.13% |
| 759:25340 | Rejection with feedback, reload, new request and no copied proof. | 6.50% |
| 759:25473 | Keep, reopen and confirm cancellation. The first dialog was too high. Corrected the safe-area offset. | 11.59% |

The latest node scripts/visual-fixtures.cjs --attendance passed after repairing a fixture collision. Timestamp text reflects the server, attachment metadata is real, and typography, dropdown icons, system bars and content beneath the modal still differ. The card layout and approval flow need device verification. Next compare the grade overview and details, progress and collection on the same student fixture.

## Reference recovery · 20:29 local time, counts updated through F062

The 129 original source images were retained. The other 125 were retrieved from the same Figma file and page with the original MCP session. All decode as PNG. The 241 full screens match the source metadata including 844 × 390 landscape and the taller F054. The 13 toast PNGs are either 350 × 72 or 382 × 78 including shadow. Compare those against corresponding overlay bounds. No stretching or replacement of source files.

| Module | Mapped app captures and measured pairs | Reference PNGs |
|---|---:|---:|
| 1 | 39 | 40 |
| 2 | 24 | 24 |
| 3 | 17 | 20 |
| 4 | 34 | 34 |
| 5 | 12 | 12 |
| 6 | 26 | 26 |
| 7 | 10 | 13 |
| 8 | 1 | 24 |
| 9 | 3 | 9 |
| 10 | 1 | 25 |
| 11 | 2 | 14 |
| Toasts | 0 | 13 |

The comparison gallery now includes every source. These are counts of paired files, independent of quality. Review the newly matched module 4 variants and resolve outstanding differences. F045 empty and F050 celebration have now been compared. Keep live browser verification separate from synthetic, deterministic PostgreSQL fixture checks.

## Module 5 · grades, progress and badges

All 12 source frames now have app comparisons. F045 default and empty differ by 7.67% and 4.69%, F046 by 5.45%, F047 by 7.93%, F050 collection by 7.46% and celebration by 6.07%. The full gallery has 131 of 254 pairs. These metrics include platform chrome, fonts, dates and fixture data. No pixel acceptance declared.

Recovered the original six badge SVGs, award, dropdown and empty-state illustration. Restored the two-line F045 heading, original placement of the term selector and chart, bottom navigation, separate empty term, actionable grade history, progress and a dedicated F050 celebration. Compared real results from three active subjects, one empty term, 18 of 24 submitted and three of six achievements. The isolated test covers term selection, grade detail to essay detail, filters and dismissal. The dashboard still offers the pre-existing first-lesson acknowledgement separately.

Follow up on grade weighting, rank thresholds and update dates when reviewing F082. Figma shows a weighted example while the existing server only supports arithmetic means. This pass retains the real arithmetic results and does not manufacture weights, dates or ranks. The collection uses one newly completed lesson as a learning day. Verify that interpretation against a future explicit goal setting. Header glyphs, font metrics, announcement text, chart marks and lesson totals remain subject to comparison. Exact next route is F051, with 26 lecturer classroom variants across module 6.

## Module 6 · F051–054 first comparison · 2026-12-16

Nine browser states from node scripts/visual-fixtures.cjs --lecturer. Review backend/.local/phase14/comparisons/index.html and metrics.csv. F054 is 390 × 865. Others are 390 × 844. Existing source PNGs remain unchanged.

| Screen | Changed pixels (%) | Review |
| --- | --- | --- |
| F051 default / empty / loading | 9.30 / 7.51 / 5.36 | Reinstated header spacing, private avatar or initials, schedule and counts, loading rows and empty hero. The scrollable recent card appears earlier than in the reference. |
| F052 active / archived / empty | 8.23 / 8.24 / 4.81 | Verified search, subject selection and reset, archive switch, empty CTA. Real counts, covers and archive info. |
| F053 default / validation | 5.65 / 6.01 | Two-column picker, red fields, actionable cover zone, editable schedule and footer. |
| F054 success | 9.31 | Original artwork, live QR, code and deployment-specific deep link. Copy read back and route id verified. |

139/254 comparisons. No pixel-perfect signoff. Remaining differences include native chrome, text metrics and content, icons, task and enrollment totals, link and scannable code. Empty dashboard copy is neutral because no gender is inferred. Need physical share and picker checks. Latest tests also verify rejection of oversized, non-image and unauthorized covers, revocation after leaving, and retry without duplicate creation. Next is F055 classroom with live content, then F055-S and F055-A. Retain real functionality while matching the original controls.

## Module 6 · F055, F055-S, F055-A · 2026-12-16

The original Expo board and settings components now bind to API data. Original 100 × 96 pinned artwork from 57:6854 and archive symbol from 759:27986. The first settings comparison caught a transient save toast. The runner now waits for natural dismissal, captures the actual modal and checks cancel before confirming. Browser --board posted a comment, reloaded it, edited and reopened settings, checked the immutable enrollment code, canceled and then confirmed archive, verified the archived list, reopened the post and checked retained comments and absent write controls.

| Figma | Fixture | Changed pixels |
| --- | --- | --- |
| 759:26808 | F055 | 11.01% |
| 759:27908 | F055-settings | 3.95% |
| 759:27947 | F055-archive | 5.62% |

142 comparisons total. Remaining differences include heading and feed wrapping, post and enrollment data, bottom tabs and device chrome. Other destination tabs need individual interaction checks with their modules. No native or pixel-perfect approval. Resume F056 roster. Existing fixtures and screenshots remain under backend/.local/phase14.

## Module 6 · F056 and F058 · 2026-12-16

The --roster scenario uses 40 active and 3 pending synthetic memberships in nethoc_test. It verified contact filtering, rejecting and approving different requests, confirming removal on the correct row, 8.5 from three grades, 23/25 attendance (92%), saving and reloading a private note, the selected student's report and exactly two participants in the persisted direct chat. The focused API tests deny other lecturers and students, validate note length and revoke access after removal.

F056 759:26884 differs by 6.71%, F056-pending 759:26956 by 7.51%, F058 759:27141 by 10.44%. Gallery now contains 145 pairs. Remaining differences include extra real roster rows below the first student, request dates, type metrics, native chrome and the measured grade count instead of an unproven trend. F084 still needs its own screen treatment. Next compare both F057 Excel import states, then F059–062. No module or device signoff.

## Module 6 · F057 · 2026-12-16

F057 759:27023 changed 8.31% and F057-error 759:27075 changed 7.26%. Two actual browser comparisons. Verified through --invitations including template download, upload, preview, skip and remove, manual addition, persisted invitations and independent acceptance. The screenshot shows the actual file size, contact rows and row actions. Device chrome, typography and those dynamic values differ. Pending native picker and share checks. 147/254 states compared. Resume F059, preserving meeting creation, approval rules and materials.


## Module 6 · F059–061 · 2026-12-16

At 390×844, --teaching compared F059 759:27172 5.63% changed, saved 27333 5.94%, unsaved 27495 5.93%, F060 27657 6.79%, F061 27715 8.22%, approved 28014 8.76%, empty 27799 8.84%. 154/254 compared. Source card geometry lined up after fixing the identity and action heights. Dynamic names, 11 resolved requests vs 8 in the empty source, evidence filenames, icons, type and device chrome still differ. No pixel signoff.

Real API and browser evidence includes 40 saved records, changed mark after reload, a protected back action, four sessions with 150/160 present, an empty prior month, exact meeting navigation, material picker entry, opening a private image, both decision types and approved leave surviving all-present. Recheck actual uploads and creation in module integration, native back and share on devices. Next F062 default and scheduled variants.


## Module 6 · F062 · 2026-12-16

F062 759:27834 measured 7.37% changed, scheduled 759:27868 measured 7.35%. 26/26 Module 6 references now paired, 156/254 overall. Repaired a 20 px inset retained from loading, matched the input and upload heights, replaced mismatched platform switches with 44×24 tracks and checked the separate scheduled footer. The 390×844 comparison still shows font metrics, line wrapping, name casing, icon and device chrome differences. See fixture/F062-current.png and fixture/F062-scheduled-current.png under backend/.local/phase14. No pixel signoff.

The --announcements run tested a missing body, invalid date, future Vietnam schedule, all versus selected recipients, required selection, pinning, comments disabled and a real PNG opened under the student's session. Restricted delivery and file denial verified independently by backend tests. First integrated smoke exposed a cached zero pending count after another account requested access. The roster now refreshes the class summary and membership rows on entry. The rerun passed approval and student reload. Further integration evidence follows below.

## Module 6 integration · 2026-12-16

Latest unmasked 390×844 web comparisons except F054 at 390×865. The smoke test passed after selecting the leave detail by heading. All 26 class states passed the dedicated --classes workflow including editing one of two schedule rows with a fixed clock. A full run had exposed duplicate timestamp keys there. Replaced them with unique UUIDs. The following measurements supersede the earlier captures. The final three student lesson mappings were recovered from existing evidence and are queued for correction.

| State | Node | Changed pixels |
|---|---|---:|
| F027-error | 759:18336 | 33.21% |
| F028-empty | 759:18057 | 24.05% |
| F030 | 759:18297 | 82.09% |
| F051 | 759:26473 | 5.96% |
| F051-empty | 759:26532 | 6.97% |
| F051-loading | 759:26549 | 5.03% |
| F052 | 759:26566 | 7.38% |
| F052-empty | 759:26676 | 4.27% |
| F052-archived | 759:26634 | 8.0% |
| F053-error | 759:26740 | 5.88% |
| F053 | 759:26707 | 5.59% |
| F054 | 759:26777 | 7.46% |
| F055 | 759:26808 | 9.53% |
| F055-archive | 759:27947 | 5.03% |
| F055-settings | 759:27908 | 3.93% |
| F056-pending | 759:26956 | 8.34% |
| F056 | 759:26884 | 7.5% |
| F057-error | 759:27075 | 7.07% |
| F057 | 759:27023 | 8.11% |
| F058 | 759:27141 | 10.45% |
| F059-unsaved | 759:27495 | 5.8% |
| F059 | 759:27172 | 5.48% |
| F059-saved | 759:27333 | 5.8% |
| F060 | 759:27657 | 5.98% |
| F061 | 759:27715 | 7.42% |
| F061-empty | 759:27799 | 8.47% |
| F061-approved | 759:28014 | 7.99% |
| F062 | 759:27834 | 7.35% |
| F062-scheduled | 759:27868 | 7.09% |

F051 now reserves the 76 px below its viewport and uses 12 pending grades and three pending leave requests. The test day has two real sessions. The source shows two of four complete. F055 now includes 38 distinct readers and six comments before the test adds a seventh. F056 contains additional active members and F058 uses calculated indicators. Real photos, values, timestamps, generated codes, typography, icons and OS chrome still differ. Manual device and interaction checks remain open. No thresholds were introduced.


## M3 follow-up · PDF, empty notes and completion
| Node | Route | Change and observed result |
|---|---|---|
| 759:18336 F027-E | lessons/pdf/[id] | Replaced inline failure with full PDF failure layout, retained retry and return. Aborted real file request then restored it and exercised paging and zoom. Changed pixels 33.21 → 5.95%, F027 success 9.98%. File details, status chrome and type differ. |
| 759:18057 F028 empty | lessons/notes/[id] | Restored centered card and timestamp action, opened 01:40 editor, cancelled and returned. 24.05 → 2.98%. Font and device chrome remain. |
| 759:18297 F030 | lessons/video/[id] | Compact completion modal over summary with progress and next lesson. Real targeted assignment opens essay detail, then back and next lesson. 82.09 → 23.59%. Dynamic name, summary, video frame, typography and chrome differ. Original footage unavailable in playable form. |
Web run --lesson-states, 390×844. Unmasked comparisons. Still need native offline F029 captures at matching dimensions and permission F011. Next F063 populated and empty, then editor and publishing. No visual signoff.


## M7 · F063 lesson management

- 759:21457 and 759:21555, (lecturer)/lessons/manage.tsx. The populated and empty prototype variants previously used simplified status lines and incomplete production actions. Restored header, field, tabs, chapter and lesson geometry, badges, fixed create action, bottom navigation, empty card and library entry. --management captures real owner data, checks collapse, drag and menu reordering, reload persistence, course switching and chapter creation.
- Unmasked 390×844 comparisons 7.45% populated and 5.97% empty. Video durations still need actual media metadata, fixture scheduling uses 2099 to remain future-dated, font metrics, bottom icon sizes, empty icon and device chrome differ. Native drag still requires confirmation. No pixel signoff. Next F064 759:21603 and 21647 then media, schedule, preview and library.


## M7 · F064 lesson editor

- 759:21603 saved and 759:21647 saving, (lecturer)/lessons/create.tsx. Restored segmented formats, context, title, description, private file details, real assignment selector, preview, save status and sticky actions. Both captures differ by 5.87% at 390×844. The 603 KB QA video, duration, instructor name, spinner, icons, text rendering and OS chrome still differ.
- --editor exercised a held PATCH with a second edit, recovery after an aborted request, assignment removal and reselection, preview/back, new reading draft, reopening and publishing to an empty QA class. Tests assert persisted content, draft isolation and publication. Earlier generic attachment sheet, publish form and preview remain interim destinations until F065–067. Next exercise upload, retry and real progress using the existing private QA video. No pixel or device signoff.


## M7 · F065 lesson media

- (lecturer)/lessons/upload.tsx now uses a real picker, upload progress, cancellation, retry and captions. Replaced the production editor fallback. --upload compared 759:21685 5.90% changed (real 64% XHR), 759:21722 6.35% (interrupted retry), 759:21759 5.55% (ready with SRT). Scoped private QA MP4, 720 seconds, 617161 bytes. Screen size 390×844. Actual bytes, duration, ETA, icons, device chrome and text rendering differ. The source progress graphic is shorter than the indicated 64%. Runtime displays the measured fraction. The network failure capture is at the start of a retry.
- Browser cancellation and Playwright network disconnection are separate checks. Recovery reuses the selected file, persists to a lesson, checks the owner, duration and captions in PostgreSQL and opens publishing. Student playback verifies captions in portrait and landscape, with off/on switching. Picker access via Drive relies on a configured system file provider or downloaded/synced file on web. Direct cloud import and native provider behavior are unverified. Next F066 and F066-S, F067 then F068.


## M7 · F066 publish and success

- 759:21797 and 759:21991, (lecturer)/lessons/publish.tsx. Restored publication sheet, class checkboxes, timing controls, notification toggle and success summary around an atomic API. Immediate single-group posting verified in --editor. --publish checked 60 + 58 students, invalid calendar date, 07:00 Vietnam schedule, server persistence in both classes, return to management and reverting the original to draft.
- Unmasked 390×844 differences F066 6.55%, F066-S 5.16%. Reference uses a past date, different video, title prefix and system bars. QA uses 2099 and real 12-minute media. F064 refreshed to 5.88% each following duration support. Next F067 759:21836 and F068 variants. Native, interaction and pixel gates remain open.

## F067 · 759:21836 · December 18 checkpoint

- 390 × 844 lecturer preview replaces the generic reading screen in API mode. The --preview run opened a draft from management and checked the filtered outline, playback, pause, seek, speed, note persistence after reload, deletion, materials dismissal and completion to the same class. No progress request or lecturer progress row. --editor covered preview and back. Still check the edit link and device behavior.
- fixture/F067-current.png against figma/759-21836.png in backend/.local/phase14 shows 25.41% changed. The QA video has captions and lasts 12 minutes. Figma uses a different 20-minute lecture with two materials. Reuse the existing chalkboard asset for a separate test clip, then compare without masking. Keep production media private and dynamic. F068 selected, empty and detail remain unpaired.
