# Project Architecture (Feature-Based + Expo Router)

Dự án tổ chức theo mô hình **Feature-Based Architecture** kết hợp với **Expo Router** (`src/app/`) để dễ bảo trì, dễ tách module khi mở rộng tính năng hoặc làm việc nhóm.

## Cấu trúc thư mục

```text
src/
├── app/                     # Chỉ chứa route screens & _layout.tsx (Expo Router)
├── features/                # Các module nghiệp vụ độc lập
│   ├── auth/                # Xác thực người dùng
│   ├── courses/             # Danh mục, tìm kiếm & chi tiết khóa học
│   ├── lessons/             # Nội dung bài học, video, quiz, tiến độ
│   └── profile/             # Hồ sơ & thống kê học tập
│       ├── components/      # UI riêng của feature
│       ├── hooks/           # Hook riêng của feature
│       ├── services/        # Gọi API riêng của feature
│       ├── types.ts         # Domain types của feature
│       └── index.ts         # Public API (barrel export)
├── components/              # Shared UI dùng chung giữa nhiều feature
│   ├── ui/                  # Design system primitives (Button, Input, Card...)
│   └── layout/              # Wrapper bố cục (ScreenContainer, Header...)
├── services/                # Hạ tầng dùng chung
│   ├── api/                 # HTTP client & endpoints
│   └── storage/             # Adapter lưu trữ cục bộ (SecureStore / AsyncStorage)
├── store/                   # Global client state (khi nhiều feature cần chia sẻ state)
├── providers/               # App-level React providers (SafeArea, Query, Theme, Auth...)
├── hooks/                   # Shared custom hooks
├── constants/               # Cấu hình, theme tokens, static routes
├── types/                   # Shared TypeScript types (ApiResponse, Pagination...)
└── utils/                   # Pure helper functions (format, validation, cn...)
```

## Quy tắc phụ thuộc (Dependency Rules)

1. **`src/app/` phải mỏng (thin routes)**: File trong `src/app/` chỉ làm nhiệm vụ điều hướng, đọc params và ghép component từ `src/features/*` và `src/components/*`. Không đặt business logic, API calls hay helper trong `src/app/`.
2. **Import một chiều**:
   - `src/app/` → được import từ `src/features/*` và tầng shared (`components`, `hooks`, `providers`, `constants`, `utils`, `types`).
   - `src/features/<A>/` → được import từ tầng shared; **tránh** import chéo trực tiếp vào file nội bộ của `src/features/<B>/`. Nếu cần dùng chung, hãy đưa lên tầng shared hoặc chỉ import qua public API `@/features/<B>`.
   - Tầng shared (`components`, `services`, `utils`, `types`, `hooks`) → **không** import ngược từ `src/features/` hay `src/app/`.
3. **Luôn import qua Public API (`index.ts`)** của mỗi feature:
   - Nên dùng: `import { courseService, type Course } from '@/features/courses';`
   - Tránh dùng: `import { courseService } from '@/features/courses/services/courseService';`

## Quy trình thêm một Feature mới (ví dụ: `quizzes`)

1. Tạo thư mục `src/features/quizzes/` với `components/`, `hooks/`, `services/`, `types.ts`, `index.ts`.
2. Thêm endpoint vào `src/services/api/endpoints.ts`.
3. Export các component/hook/service/type cần dùng ra ngoài qua `src/features/quizzes/index.ts`.
4. Tạo screen route tương ứng trong `src/app/` (ví dụ `src/app/quizzes/[id].tsx`) chỉ để kết nối navigation với feature.
