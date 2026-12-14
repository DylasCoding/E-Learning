# Kế hoạch triển khai ứng dụng E-Learning từ Figma `UI (Fixed Test)`

Tài liệu này phân tích trực tiếp trang **`UI (Fixed Test)`** (`node-id=567:14855`) trên file Figma `Project-E-Learning` và đề xuất lộ trình triển khai từng bước trên nền tảng **Expo SDK 58 + Expo Router + NativeWind + Feature-Based Architecture** với lớp **Mock API có trạng thái (Stateful Mock API)**.

---

## 1. Tổng quan phạm vi từ Figma

| Chỉ số | Số lượng đo từ Figma | Ghi chú khi chuyển sang React Native |
| :--- | :---: | :--- |
| **Tổng số Section** | **12 sections** | 11 module nghiệp vụ + 1 nhóm Overlays & Toast |
| **Tổng số Frame** | **254 frames** | Chuẩn mobile `390 × 844` (và `844 × 390` cho Video ngang `F025`) |
| **Màn hình / Modal logic** | **~106–121 màn hình** | Hơn 130 frame là biến thể trạng thái (*Loading, Empty, Error, Saved, Draft, Role*) → gom vào **state** của cùng 1 component |
| **Prototype interactions** | **1,262 kết nối** | Bao gồm điều hướng tab, stack, modal, bottom sheet, toast overlay và auto-delay |
| **Vai trò người dùng** | **2 vai trò** | **Sinh viên (Student)** & **Giảng viên (Lecturer)**, mỗi vai trò có **5 Bottom Tabs** riêng |

### Bản đồ 12 Section trên Figma

| # | Module trên Figma | Frames | Mã màn hình | Vai trò |
| :-: | :--- | :-: | :--- | :--- |
| 1 | **Module 1: Onboarding & Auth** | 40 | `F001`–`F012`, `FA01`–`FA03` | Chung (rẽ nhánh SV / GV) |
| 2 | **Module 2 – Student: Home & Class** | 24 | `F013`–`F022` | Sinh viên |
| 3 | **Module 3 – Student: Lessons** | 20 | `F023`–`F030` | Sinh viên |
| 4 | **Module 4 – Student: Exercises & Test** | 34 | `F031`–`F044` | Sinh viên |
| 5 | **Module 5 – Student: Mark & Progress** | 12 | `F045`–`F050` | Sinh viên |
| 6 | **Module 6 – Lecturer: Class Management** | 26 | `F051`–`F062` | Giảng viên |
| 7 | **Module 7 – Lecturer: Lessons & Document** | 13 | `F063`–`F068` | Giảng viên |
| 8 | **Module 8 – Lecturer: Assign & Grade** | 24 | `F069`–`F082` | Giảng viên |
| 9 | **Module 9 – Lecturer: Report** | 9 | `F083`–`F086` | Giảng viên |
| 10 | **Module 10: Conversation & Calendar** | 25 | `F087`–`F092` | Dùng chung (SV & GV) |
| 11 | **Module 11: Profile & Settings** | 14 | `F093`–`F106` | Dùng chung (SV & GV) |
| 12 | **Overlays & Toast (bổ sung)** | 13 | 13 loại `TOAST` | Toàn ứng dụng |

---

## 2. Kiến trúc Điều hướng & Cấu trúc Code

### Sơ đồ điều hướng khớp Prototype Figma

```mermaid
flowchart TD
  Splash["F001 Splash / Role Gate"] --> Auth["/(auth) Onboarding & Auth (F002-F012, FA01-FA03)"]
  Auth -->|"Role = Student"| StudentTabs["/(student)/(tabs) — 5 Bottom Tabs"]
  Auth -->|"Role = Lecturer"| LecturerTabs["/(lecturer)/(tabs) — 5 Bottom Tabs"]

  StudentTabs --> ST1["Tab 1: Trang chủ (F013)"]
  StudentTabs --> ST2["Tab 2: Lớp học (F014)"]
  StudentTabs --> ST3["Tab 3: Bài tập (F031)"]
  StudentTabs --> ST4["Tab 4: Tin nhắn (F087-HS)"]
  StudentTabs --> ST5["Tab 5: Tài khoản (F094)"]

  LecturerTabs --> LT1["Tab 1: Trang chủ GV (F051)"]
  LecturerTabs --> LT2["Tab 2: Lớp học GV (F052)"]
  LecturerTabs --> LT3["Tab 3: Chấm bài (F077)"]
  LecturerTabs --> LT4["Tab 4: Tin nhắn GV (F087-GV)"]
  LecturerTabs --> LT5["Tab 5: Tài khoản GV (F101)"]

  ST2 --> SClass["Stack Lớp học SV: F015-F022, Bài học F023-F030, Điểm F045-F050"]
  ST3 --> SExam["Stack Bài tập & Kiểm tra: F032-F044"]
  LT2 --> LClass["Stack Lớp học GV: F053-F068, Giao bài F069-F082, Báo cáo F083-F086"]
  ST4 --> SharedChat["Stack dùng chung: Chat F088-F089, Q&A F090-F091, Lịch F092"]
  LT4 --> SharedChat
  ST5 --> SharedSettings["Stack cài đặt dùng chung: F093, F095-F106"]
  LT5 --> SharedSettings
```

### Mở rộng thư mục `src/features/` & `src/mocks/`

Dựa trên cấu trúc Feature-Based hiện có, mở rộng thêm các domain khớp 1-1 với Figma:

```text
src/
├── app/
│   ├── _layout.tsx                  # Root layout + AppProviders + ToastHost
│   ├── (auth)/                      # Module 1: F001-F012, FA01-FA03
│   ├── (student)/                   # Module 2, 3, 4, 5 + (tabs) 5 tab SV
│   ├── (lecturer)/                  # Module 6, 7, 8, 9 + (tabs) 5 tab GV
│   └── (shared)/                    # Module 10 (chat, qa, calendar) & Module 11 (settings, notifications)
├── features/
│   ├── auth/                        # Module 1 (Onboarding + Auth)
│   ├── classes/                     # Module 2 (SV) & Module 6 (GV)
│   ├── lessons/                     # Module 3 (SV) & Module 7 (GV)
│   ├── assignments/                 # Module 4 (SV) & Module 8 (GV)
│   ├── grades/                      # Module 5 (SV: điểm, điểm danh, đơn nghỉ, huy hiệu)
│   ├── reports/                     # Module 9 (GV: tổng quan, báo cáo, xuất file)
│   ├── messages/                    # Module 10 (Chat 1-1, Chat nhóm, Q&A)
│   ├── calendar/                    # Module 10 (Lịch tháng, Lịch tuần, Sự kiện)
│   └── profile/                     # Module 11 (Hồ sơ, Cài đặt, Thông báo)
└── mocks/                           # Lớp giả lập API stateful
    ├── db.ts                        # Dữ liệu mẫu thống nhất (cùng lớp, bài học, bài tập giữa SV & GV)
    ├── delay.ts                     # Giả lập độ trễ mạng & kịch bản lỗi/rỗng/offline
    └── handlers/                    # Mock service theo từng feature (cùng interface với API thật)
```

---

## 3. Chiến lược Mock API để demo "như thật" và dễ gắn Server sau này

> [!IMPORTANT]
> **Nguyên tắc vàng**: Mọi màn hình chỉ gọi qua `src/features/<feature>/services/*`. Khi `APP_CONFIG.useMockApi = true`, service trả về dữ liệu từ **Stateful Mock DB** trong `src/mocks/`. Khi có backend thật, chỉ cần đổi cờ và trỏ `apiClient` — **không phải sửa lại UI**.

1. **Stateful In-Memory Mock DB (`src/mocks/db.ts`)**:
   - Khi sinh viên gửi đơn xin nghỉ (`F049`), nộp bài (`F035`), hoặc nhắn tin (`F088`), dữ liệu được **cập nhật thật trong mock store**.
   - Khi chuyển sang tài khoản giảng viên, giảng viên sẽ **thấy ngay** đơn xin nghỉ đó ở `F061`, bài nộp đó ở hàng đợi `F077`, và tin nhắn ở `F087`!
2. **Giả lập trạng thái Loading / Empty / Error / Offline**:
   - Hỗ trợ `mockDelay(300–600ms)` để hiển thị Skeleton (`F013 Đang tải`, `F016 Đang tải`, `F024 Đang tải video`...).
   - Có **Dev Scenario Switcher** ẩn (hoặc bật ở màn Cài đặt) để test nhanh các trạng thái biên trên Figma: *Mạng chậm / Mất mạng / Rỗng dữ liệu / Hết bộ nhớ offline / Chuyển nhanh SV ↔ GV*.

---

## 4. Lộ trình triển khai từng bước (8 Phases)

> [!TIP]
> **Thứ tự ưu tiên**: Xây **Design System + Mock Engine** trước → hoàn thiện **end-to-end luồng Sinh viên** (Phase 1–5) để có sản phẩm demo được ngay → xây **luồng Giảng viên** (Phase 6–7, tái sử dụng mạnh component từ SV) → hoàn thiện **luồng tương tác 2 chiều Chat/Lịch & QA Prototype** (Phase 8).

### Phase 0 — Foundation, Design System & Mock Engine
- Trích xuất toàn bộ design tokens từ Figma (bảng màu chính/phụ/trạng thái, font chữ, spacing, border-radius, shadow) vào `tailwind.config.js` và `src/constants/theme.ts`.
- Dựng bộ Shared UI tái sử dụng cao trong `src/components/ui/`:
  - `Button`, `TextInput`, `Card`, `Badge`/`Chip`, `Avatar`, `SectionHeader`, `Divider`, `Switch`, `Checkbox`, `Radio`.
  - `AppHeader`, `BottomSheet`, `ConfirmModal`, `Skeleton`, `EmptyState`, `ErrorRetryView`.
  - **Global Toast System** hỗ trợ đủ **13 loại Toast** ở section *Overlays & Toast* (`copy`, `share`, `remind`, `excel`, `pdf`, `lock`, `resend`, `comment`, `cache`, `correct`, `saveq`, `link`, `required`).
- Cài đặt thư viện nền tảng cần thiết (qua `npx expo install`):
  - State management: `zustand` + `@react-native-async-storage/async-storage` (lưu session & mock state).
  - Icons: `@expo/vector-icons` hoặc `lucide-react-native` (khớp với bộ icon trên Figma).
- Dựng `src/mocks/db.ts` với bộ dữ liệu mẫu đồng nhất (2 tài khoản demo SV/GV, 3–4 lớp học, bài giảng, bài tập, bài kiểm tra, điểm, lịch học, tin nhắn).

### Phase 1 — Module 1: Onboarding & Auth (`F001`–`F012`, `FA01`–`FA03`)
*40 frames → ~15 màn hình logic*
- **Luồng khởi động & Auth**: Splash (`F001`) → 3 slide Giới thiệu (`F002`–`F004`) → Đăng nhập (`FA01`, lỗi `FA01b`) / Đăng ký (`FA02`, điền đủ, lỗi, xác thực email `FA02b`) / Quên mật khẩu (`FA03`).
- **Luồng thiết lập lần đầu (rẽ nhánh SV / GV)**:
  - Chọn vai trò (`F005`) → Chọn trường với tìm kiếm / rỗng / lỗi / nhập thủ công (`F006`) → Xin quyền thông báo (`F007`) → Xin quyền máy ảnh & thư viện (`F008`) → Hướng dẫn 3 bước cho SV (`F009`) hoặc GV (`F010`) → Hoàn thiện hồ sơ SV (`F011`) hoặc GV (`F012`) gồm chọn nguồn ảnh đại diện & xử lý từ chối quyền.
- Kết thúc Phase 1: Đăng nhập/Đăng ký điều hướng đúng sang `/(student)/(tabs)` hoặc `/(lecturer)/(tabs)`.

### Phase 2 — Module 2 (Student Home & Class) + Module 11 (Profile & Settings)
*38 frames → ~23 màn hình logic*
- **Dựng khung 5 Bottom Tabs của Sinh viên** (`Home`, `Lớp học`, `Bài tập`, `Tin nhắn`, `Tài khoản`).
- **Module 2 (`F013`–`F022`)**:
  - Trang chủ SV (`F013`: mặc định / đang tải / chưa tham gia lớp) với các điểm điều hướng nhanh sang Lịch tuần, Buổi học, Bài tập, Bài học, Thông báo.
  - Danh sách lớp của tôi (`F014`: đang học / lưu trữ / rỗng / sau khi rời lớp).
  - Tham gia lớp bằng mã (`F015`: xem trước / mã sai / chờ duyệt / bị từ chối `F015-R` / đã tham gia) + Quét mã QR (`F015-Q` — dùng `expo-camera` hoặc chế độ quét giả lập).
  - Không gian lớp học: Bảng tin (`F016`), Chi tiết thông báo & bình luận (`F017`), Thành viên lớp (`F018`), Chi tiết buổi học 3 trạng thái sắp/đang/đã kết thúc (`F020`), Tài liệu lớp dạng thư mục (`F021`), Modal xác nhận rời lớp (`F022`).
- **Module 11 (`F093`–`F106`)** *(làm sớm để hoàn thiện vòng đời tài khoản)*:
  - Hộp thông báo hệ thống (`F093`), Tài khoản SV (`F094`) & GV (`F101`), Chỉnh sửa hồ sơ + cảnh báo chưa lưu (`F095`, `F106`), Cài đặt (`F097`), Cài đặt thông báo (`F098`), Bảo mật & Đổi mật khẩu (`F099`, `F102`), Trợ giúp & Form liên hệ (`F100`, `F105`), Modal Đăng xuất (`F103`) & Xóa tài khoản (`F104`).

### Phase 3 — Module 3: Student Lessons (`F023`–`F030`)
*20 frames → ~9 màn hình logic*
- Danh sách chương & bài học (`F023`, gồm trạng thái bài chưa mở/hẹn giờ → kích hoạt `TOAST — lock`).
- Video Player (`expo-video` + `expo-screen-orientation`):
  - Dọc (`F024`): trạng thái đang tải, đang phát, tạm dừng, lỗi có thể thử lại + các tab Ghi chú / Hỏi đáp / Tài liệu.
  - Ngang fullscreen (`F025`): hiện điều khiển và tự ẩn sau delay (`AFTER_DELAY`), chạm để hiện lại.
- Bài học dạng đọc (`F026`: đang đọc / đánh dấu đã học) và Xem PDF/Slide (`F027`, lỗi tải `F027-E` + `TOAST — pdf`).
- Ghi chú cá nhân theo mốc thời gian (`F028`: danh sách / rỗng / đang sửa tại timestamp).
- Quản lý bài học đã tải offline (`F029`: đang ngoại tuyến / rỗng / đang tải Wi-Fi / hết bộ nhớ) + Modal chúc mừng hoàn thành bài học (`F030`).

### Phase 4 — Module 4: Student Exercises & Test (`F031`–`F044`)
*34 frames → ~16 màn hình logic*
- **Bài tập tự luận**:
  - Danh sách bài tập với 3 tab (`Cần làm` / `Đã nộp` / `Quá hạn` + trạng thái rỗng từng tab — `F031`).
  - Chi tiết bài tập tự luận 4 trạng thái (`F032`: chưa nộp / đã nộp / trả làm lại / đã chấm).
  - Soạn bài làm (`F033`, bản nháp `F033-D`, đang tải lên, lỗi tệp quá lớn) + Chụp ảnh nhiều trang, xem trước/cắt/xoay (`F034` — dùng `expo-image-picker` / `expo-camera`).
  - Modal xác nhận nộp bài (`F035`: đúng hạn vs nộp muộn) → Nộp thành công (`F036`).
- **Bài kiểm tra trực tuyến (Quiz Engine)**:
  - Giới thiệu bài kiểm tra (`F037`: đang mở / chưa mở / đã đóng).
  - Giao diện làm bài dùng chung khung Timer + thanh tiến độ + banner mất kết nối (`F038-R`), hỗ trợ 3 loại câu hỏi: 1 đáp án (`F038`), nhiều đáp án (`F039`), điền từ/tự luận ngắn (`F040`) với trạng thái sắp hết giờ.
  - Bảng tổng quan câu hỏi (`F041`), Xác nhận nộp / Tự động nộp khi hết giờ (`F042`), Màn kết quả ngay hoặc chờ GV công bố (`F043`), Xem lại đáp án & giải thích (`F044`).

### Phase 5 — Module 5: Student Mark & Progress (`F045`–`F050`)
*12 frames → ~7 màn hình logic*
- Bảng điểm tổng (`F045`: có điểm / chưa có điểm) & Chi tiết điểm theo từng lớp (`F046`).
- Tiến độ học tập tổng quan (`F047` — thanh tiến độ/biểu đồ gọn).
- Điểm danh của tôi theo lịch tháng (`F048`).
- Luồng đơn xin nghỉ học (`F049`: soạn đơn / chờ duyệt / đã duyệt / từ chối + modal xác nhận huỷ `F049-C`).
- Huy hiệu & thành tích (`F050`: bộ sưu tập + modal nhận huy hiệu mới).
- **🎯 Milestone 1**: Toàn bộ hành trình Sinh viên chạy mượt end-to-end với Mock API!

### Phase 6 — Module 6 & Module 7: Lecturer Class Management, Lessons & Document (`F051`–`F068`)
*39 frames → ~21 màn hình logic*
- **Dựng khung 5 Bottom Tabs của Giảng viên** (`Trang chủ`, `Lớp học`, `Chấm bài`, `Tin nhắn`, `Tài khoản`).
- **Module 6 (`F051`–`F062`)**:
  - Trang chủ GV (`F051`: mặc định / trống / đang tải) & Danh sách lớp GV (`F052`: đang dạy / lưu trữ / trống).
  - Tạo lớp học + validation (`F053`) → Tạo lớp thành công + copy mã lớp (`F054` + `TOAST — copy`).
  - Bảng tin lớp GV (`F055`), Cài đặt lớp (`F055-S`), Xác nhận lưu trữ lớp (`F055-A`).
  - Quản lý sinh viên (`F056`: danh sách / tab chờ duyệt), Thêm sinh viên & báo lỗi danh sách nhập (`F057`), Hồ sơ SV trong lớp (`F058`).
  - Điểm danh lớp (`F059`: mặc định / chưa lưu / đã lưu) & Lịch sử điểm danh (`F060`).
  - Duyệt đơn xin nghỉ (`F061`: mặc định / đã duyệt / trống — cập nhật trực tiếp vào mock DB của SV!) & Đăng thông báo + hẹn giờ (`F062`).
- **Module 7 (`F063`–`F068`)**:
  - Quản lý bài giảng (`F063`), Tạo bài giảng có tự động lưu nháp (`F064`), Upload media với thanh tiến độ/lỗi/hoàn tất (`F065`).
  - Đăng & hẹn giờ cho nhiều nhóm lớp (`F066`, thành công `F066-S`), **Xem trước như sinh viên** (`F067` — tái sử dụng component từ Module 3!).
  - Thư viện tài liệu (`F068`: chọn nhiều tệp / rỗng) & Chi tiết tài liệu (`F068-D`).

### Phase 7 — Module 8 & Module 9: Lecturer Assign, Grade & Report (`F069`–`F086`)
*33 frames → ~21 màn hình logic*
- **Module 8 (`F069`–`F082`)**:
  - Danh sách bài đã giao (`F069`), Bottom sheet chọn loại bài (`F070`), Tạo bài tập tự luận có nháp & lỗi (`F071`).
  - Thiết lập bài kiểm tra (`F072`), Soạn câu hỏi (`F073` + `TOAST — saveq`), Ngân hàng câu hỏi chọn nhiều (`F074`), Giao bài cho nhiều lớp + kiểm tra ngày mở/hạn nộp (`F075`, thành công `F075-S`).
  - Theo dõi nộp bài theo tab (`F076` + `TOAST — remind`), Hàng đợi chấm bài (`F077`), Chấm bài tự luận (`F078`), Nhận xét & trả nhiều bài (`F079`, thành công `F079-S`).
  - Kết quả bài kiểm tra chưa/đã công bố (`F080`), Phân tích câu hỏi (`F081`), Sổ điểm lớp dạng bảng ma trận scroll 2 chiều (`F082`).
- **Module 9 (`F083`–`F086`)**:
  - Tổng quan lớp học + bộ lọc khoảng thời gian (`F083`), Báo cáo chi tiết sinh viên (`F084`), Danh sách sinh viên cần quan tâm (`F085`).
  - Xuất báo cáo PDF/Excel (`F086`: chọn cấu hình / đang xuất / hoàn tất / thất bại `F086-E` + `TOAST — excel`/`pdf`).

### Phase 8 — Module 10 (Conversation & Calendar) + Cross-Module QA & Polish (`F087`–`F092`)
*25 frames → ~9 màn hình logic dùng chung 2 vai trò*
- **Tin nhắn & Hỏi đáp**:
  - Danh sách hội thoại (`F087` GV/HS), Chat 1-1 với đang nhập / lỗi gửi / xoá tin / nhận tin mới (`F088`, `F088-D`, `F088-N`).
  - Chat nhóm lớp (`F089`, gồm nút tắt/bật chat của GV).
  - Hỏi đáp bài học Q&A (`F090`), Chi tiết câu hỏi (`F091`), Đặt câu hỏi mới (`F090-N`).
- **Lịch học & Sự kiện**:
  - Lịch tháng (`F092`), Lịch tuần cho SV (`F092-W`), Tạo sự kiện (`F092-N`), Chi tiết sự kiện (`F092-D`).
- **QA toàn bộ prototype & tối ưu**:
  - Đối chiếu lại các liên kết xuyên module (Home SV → Lịch tuần, Video → Q&A/Ghi chú, Bài tập → Camera, GV chấm điểm/duyệt đơn → SV thấy cập nhật).
  - Kiểm tra `npx tsc --noEmit`, `npx expo lint`, test trên cả Android/iOS (Expo Go) và Web.

---

## 5. Quy trình thực thi lặp lại cho từng Phase (Figma → Code)

Để giữ tốc độ cao mà vẫn sát thiết kế Figma:
1. **Đọc thiết kế theo cụm màn hình**: Gọi `get_design_context` + `get_screenshot` cho từng nhóm 2–4 màn hình có liên quan trong Phase hiện tại.
2. **Gom biến thể thành State**: Thay vì tạo nhiều màn hình rời rạc cho Loading/Empty/Error, code 1 màn hình chuẩn nhận state từ hook.
3. **Đấu nối Mock Service + Prototype navigation**: Bảo đảm mọi nút bấm, back, modal, bottom sheet, toast đều hoạt động đúng như trên Figma.
4. **Verify cuối mỗi Phase**: Chạy `npx tsc --noEmit` và `npx expo lint`, kiểm tra hiển thị thực tế trước khi chuyển sang Phase tiếp theo.

---

## 6. Câu hỏi cần chốt trước khi bắt đầu Phase 0

1. **Phạm vi ưu tiên**: Bạn muốn triển khai **đầy đủ cả 2 vai trò (Sinh viên + Giảng viên)** theo đúng thứ tự Phase 0 → Phase 8, hay cần tập trung xong **luồng Sinh viên trước (Phase 0 → 5)** để kịp tiến độ demo?
2. **Thiết bị test chính**: Bạn sẽ chạy thử chủ yếu trên **Expo Go (điện thoại thật / máy ảo)** hay **Web**? *(Ảnh hưởng tới cách giả lập Camera/QR và Video xoay ngang)*
