# Current full-stack handoff
Read [PROGRESS](PROGRESS.md) and [API_CONTRACT](API_CONTRACT.md) for current evidence, flags and outstanding work. Use [README](../README.md) for commands and [RUNBOOK](RUNBOOK.md) for release prerequisites. Sections 1–6 describe the historical prototype at 3d61beb. Prototype credentials do not authenticate to the server. Enable EXPO_PUBLIC_USE_MOCK_API=true only in development to review the older interaction variants.

---

# Nét Học (E-Learning) — Project Context Summary

> Tài liệu tổng kết ngữ cảnh dự án để bàn giao hoặc tiếp tục làm việc trên phiên AI mới mà không cần đọc log dài.
> Cập nhật gần nhất: commit `d3dc8ca` (nhánh `main`).

---

## 1. Tổng quan dự án
- **Tên ứng dụng**: **Nét Học** (E-Learning mobile app cho Sinh viên & Giảng viên).
- **Thiết kế gốc (Figma)**: `https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id=567-14855` (page `UI (Fixed Test)`, `fileKey: soCqX3gkgZKJEyd53C6yIn`).
- **Quy mô đã hoàn thành**: **8/8 Phase**, **11 Module**, **107 file route** trong `src/app/` (bao gồm toàn bộ 100 màn hình prototype, không còn placeholder).
- **Trạng thái hiện tại**: Hoạt động hoàn chỉnh với **Mock API** in-memory (`zustand`), đã tách bạch dữ liệu Giảng viên / Sinh viên, kiểm tra `tsc --noEmit` = 0 lỗi và `expo lint` = 0 lỗi.

---

## 2. Tech Stack & Môi trường
- **Framework**: Expo `~58.1.3` · Expo Router `~58.1.0` · React `19.3.0` · React Native `0.88.2` · TypeScript `~6.0.3`
- **Styling & Icons**: NativeWind `^4.2.7` + Tailwind CSS `^3.4.17` · `lucide-react-native` · Figma SVG/PNG trong `assets/figma/` render qua `expo-image`
- **State & Persistence**: Zustand `^5.1.0` · `@react-native-async-storage/async-storage`
- **Web Output**: `app.json` cấu hình `"web": { "output": "single" }` (SPA — chuyển tab nhanh, tránh SSR lag và tránh lỗi `Promise.withResolvers` trên Node 20.19)
- **Lưu ý môi trường Windows**:
  - Dùng `npx.cmd` trong PowerShell 5.1.
  - **Không cài `@expo/vector-icons`** — dùng `lucide-react-native` hoặc `expo-image` với asset SVG.
  - Không tạo/sửa tay `ios/` hay `android/` (Continuous Native Generation).
  - Luôn cài package bằng `npx.cmd expo install <pkg>`.

### Lệnh kiểm tra chuẩn
```bash
npx.cmd expo start          # Chạy dev server
npx.cmd tsc --noEmit        # Typecheck (phải = 0)
npx.cmd expo lint           # Lint (phải = 0)
npx.cmd expo-doctor         # Kiểm tra dependency & config
```

---

## 3. Cấu trúc thư mục chính
```text
d:\MyStorage\Study\y4\UXUI\E-Learning
├── AGENTS.md                         # Quy tắc Expo/RN cho agent
├── docs/
│   ├── IMPLEMENTATION_PLAN.md        # Kế hoạch chi tiết 8 Phase / 11 Module
│   └── CONTEXT.md                    # File tóm tắt ngữ cảnh này
├── assets/figma/                     # Icon SVG & ảnh minh họa tải trực tiếp từ Figma
└── src/
    ├── app/                          # Expo Router (107 file .tsx)
    │   ├── (auth)/                   # Module 1: Splash, Intro, Login, Register, Onboarding
    │   ├── (student)/
    │   │   ├── (tabs)/               # 5 tab SV: Home, Classes, Assignments, Messages, Profile
    │   │   ├── class/                # Module 2: Join, QR, Detail, Announcement, Session, Materials
    │   │   ├── lessons/              # Module 3: List, Video, Landscape, Reading, PDF, Notes, Offline
    │   │   ├── assignments/          # Module 4: Essay, Compose, Camera, Quiz Intro/Take/Result/Review
    │   │   └── grades/               # Module 5: Grades, Progress, Attendance, Leave Request, Badges
    │   ├── (lecturer)/
    │   │   ├── (tabs)/               # 5 tab GV: Home, Classes, Grading, Messages, Profile
    │   │   ├── class/                # Module 6: Create, Detail, Settings, Students, Attendance, Leave Approvals
    │   │   ├── lessons/              # Module 7: Manage, Create, Upload, Publish, Preview, Library
    │   │   ├── assignments/          # Module 8: List, Create Essay/Quiz, Question Bank, Assign, Grade, Gradebook
    │   │   └── reports/              # Module 9: Overview, Student Report, At-Risk, Export
    │   └── (shared)/                 # Module 10 & 11: Chat 1-1/Group, Q&A, Calendar, Notifications, Profile/Settings
    ├── components/
    │   ├── layout/                   # ScreenContainer, NetHocTabBar
    │   └── ui/                       # Button, Card, Badge, Avatar, BottomSheet, ConfirmModal, ToastHost, Skeleton
    ├── constants/                    # routes.ts (ROUTES map), theme.ts (NetHocColors), config.ts
    ├── features/                     # Logic & mock data phụ theo feature (auth, classes, grades, assignments, lecturer, profile)
    ├── mocks/                        # db.ts (Mock DB chính - Zustand), delay.ts
    ├── providers/                    # AppProviders.tsx (SafeAreaProvider, cssInterop, WebResponsiveShell, ToastHost)
    ├── services/                     # api/client.ts, api/endpoints.ts, storage/index.ts
    └── store/                        # useAuthStore.ts, useToastStore.ts, useDevScenarioStore.ts
```

---

## 4. Kiến trúc Mock API & Phân tách dữ liệu theo vai trò

Nguồn dữ liệu trung tâm nằm ở `src/mocks/db.ts` (`useMockDbStore`) và `src/store/useAuthStore.ts`.

### Tài khoản demo & Vũ trụ dữ liệu thống nhất
| Vai trò | ID | Họ tên | Email | Mật khẩu |
|---|---|---|---|---|
| **Sinh viên** | `stu-1` | Nguyễn Minh Anh (`23ITB042`) | `anhnm.23itb@vku.udn.vn` | `password123` |
| **Giảng viên** | `lec-1` | ThS. Trần Quốc Bảo | `baotq@vku.udn.vn` | `password123` |

*(Có nút chuyển nhanh vai trò SV ↔ GV ngay trong màn hình Tài khoản `AccountOverview.tsx`.)*

### Danh sách lớp học chuẩn trong `db.ts`
- **`cls-ux01`** (`K7M2QX`): *Thiết kế giao diện UX01* — GV `lec-1`, `status: 'active'`, SV `stu-1` `enrollmentStatus: 'joined'`.
- **`cls-rn02`** (`RN2026`): *Lập trình Di động React Native* — GV `lec-1`, `status: 'active'`, SV `stu-1` `enrollmentStatus: 'joined'`.
- **`cls-db03`** (`DB8812`): *Hệ quản trị Cơ sở dữ liệu* — GV `lec-1`, `status: 'archived'`, SV `stu-1` `enrollmentStatus: 'joined'`.
- **`cls-ai04`** (`AI2026`): *Nhập môn Trí tuệ Nhân tạo* — GV `lec-2` (*TS. Lê Minh Quân*), `status: 'active'`, SV `stu-1` `enrollmentStatus: 'not_joined'` (dùng để test luồng SV nhập mã `AI2026` tham gia lớp).

### Quy tắc cách ly dữ liệu SV / GV (đã fix ở `d3dc8ca`)
- **Classes**: GV chỉ thấy lớp `c.lecturerId === user.id`; SV chỉ thấy lớp `c.enrollmentStatus === 'joined'`. Khi GV tạo lớp mới (`createClass`), `enrollmentStatus` mặc định là `'not_joined'` để không tự nhảy vào danh sách lớp của SV.
- **Conversations**: Mỗi hội thoại có `participantIds`, `unreadForStudent`, `unreadForLecturer`. Chat riêng `conv-3` (`lec-1` ↔ `stu-2` Trần Gia Bảo) chỉ hiện ở phía GV. `sendMessage` và `markConversationRead(id, role)` cập nhật badge chưa đọc độc lập từng vai trò.
- **Notifications**: Mỗi thông báo có `targetRole: 'student' | 'lecturer'`; lọc và `markAllNotificationsRead(role)` riêng theo vai trò.
- **Assignments / Leave Requests / Calendar**: SV chỉ thấy bài tập & lịch của lớp đã tham gia (`joinedClassIds`) và đơn xin nghỉ của chính mình (`studentId`); GV chỉ thấy đơn xin nghỉ & lịch thuộc `lecturerClassIds`.
- **Auth Service**: `authService.getCurrentUser(token)` ánh xạ đúng user theo token (`mock-access-<id>` / `mock-token-<role>`).

---

## 5. Các quyết định kỹ thuật & Lỗi cần tránh (Gotchas)
1. **Safe Area & NativeWind v4**:
   - Đã đăng ký `cssInterop(SafeAreaView, { className: 'style' })` và `cssInterop(ExpoImage, { className: 'style' })` trong `src/providers/AppProviders.tsx`, kèm `initialWindowMetrics`.
   - **Không đặt** `px-*`, `pt-*`, `flex-row`, `gap-*` trực tiếp lên `<SafeAreaView>` (sẽ ghi đè padding top của safe area); luôn bọc bằng `<View>` con hoặc dùng `useSafeAreaInsets()`.
2. **Hiệu năng chuyển tab**:
   - Cả 2 file `(student)/(tabs)/_layout.tsx` và `(lecturer)/(tabs)/_layout.tsx` đều dùng `lazy: false`, `freezeOnBlur: true`, `animation: 'none'`, `detachInactiveScreens={false}`.
   - `NetHocTabBar.tsx` dùng `expo-image` với `cachePolicy="memory-disk"` & `transition={0}` (tránh nhấp nháy icon khi chuyển tab).
3. **API nội bộ quan trọng**:
   - `useToastStore.show(message: string, tone?: ToastTone, durationMs?: number)` (truyền 3 tham số rời, không truyền object).
   - `ScrollView` ref type trong RN 0.88: dùng `ComponentRef<typeof ScrollView>`.
   - `useDevScenarioStore` (trong Cài đặt) hỗ trợ giả lập trạng thái `'normal' | 'empty' | 'slow' | 'error'` để test các frame rỗng/loading/lỗi.
4. **Quy ước Git Commit**:
   - Ngắn gọn **1 dòng**, prefix `feat:...`, `update:...`, `chore:...`, tự commit sau mỗi phần hoàn thành.

---

## 6. Lịch sử triển khai (từ mới đến cũ)
- `d3dc8ca` — Tách bạch dữ liệu mock GV/SV và đồng nhất tên giảng viên/học phần.
- `54cae6e` — Tối ưu tốc độ chuyển tab và cấu hình web SPA (`output: "single"`).
- `694b17c` — Sửa SafeArea top padding và layout responsive toàn app.
- `cc813e6` — Phase 8: Chat 1-1/nhóm, Q&A, Lịch tháng/tuần và liên kết chéo các module.
- `8dfb3cc` — Phase 7: Giao bài, chấm điểm, sổ điểm và báo cáo giảng viên (Module 8–9).
- `c6c6d21` & `b8f6946` — Phase 6: Quản lý lớp, điểm danh, đơn xin nghỉ & bài giảng giảng viên (Module 6–7).
- `2472865` — Phase 5: Điểm số, tiến độ, chuyên cần, đơn xin nghỉ & huy hiệu SV (Module 5).
- `1cfb83f` — Phase 4: Bài tập tự luận, nộp ảnh & engine trắc nghiệm SV (Module 4).
- `6b55081` — Phase 3: Video, đọc bài, PDF, ghi chú & bài học offline SV (Module 3).
- `14af3fe` — Phase 2: Trang chủ SV, không gian lớp học & tài khoản/cài đặt (Module 2 & 11).
- `cb04fa5` & `bc16fc5` — Phase 0–1: Design system, UI kit, Mock DB, Onboarding & Auth (Module 1).

---

## 7. Trạng thái tích hợp ngày 16/12/2026

Ứng dụng mặc định dùng API NestJS, PostgreSQL và Prisma. Chỉ bật dữ liệu mẫu trong môi trường phát triển bằng EXPO_PUBLIC_USE_MOCK_API=true. Đọc README để cấu hình hai cơ sở dữ liệu riêng. Tài khoản giảng viên do người quản trị cấp. Người đăng ký mới có vai trò sinh viên.

Xem PROGRESS.md để biết lệnh đã chạy, giới hạn kiểm thử và điểm tiếp tục. COVERAGE.md đối chiếu từng route với màn hình dùng dữ liệu thật. Chưa phát hành bản chính thức. Cần kiểm tra trên thiết bị, xác nhận dịch vụ bên ngoài, triển khai thử và có phê duyệt trước khi phát hành.
