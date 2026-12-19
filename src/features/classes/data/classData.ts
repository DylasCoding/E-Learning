import { useMockDbStore, type MockClass } from '@/mocks';

export interface ClassMaterialItem {
  id: string;
  classId: string;
  folder: string;
  name: string;
  type: 'pdf' | 'slide' | 'doc' | 'zip';
  sizeLabel: string;
  pages?: number;
  updatedAt: string;
  /** MIME type of the stored file (API data only), used to open it in the viewer. */
  mime?: string;
}

export interface ClassMemberItem {
  id: string;
  name: string;
  role: 'lecturer' | 'student';
  code?: string;
  email: string;
}

export interface ClassSessionDetail {
  id: string;
  classId: string;
  className: string;
  title: string;
  lecturerName: string;
  dateLabel: string;
  timeRange: string;
  mode: 'Trực tuyến' | 'Trực tiếp';
  location: string;
  status: 'upcoming' | 'live' | 'ended';
  summary: string;
  meetingLink: string;
}

export const MOCK_CLASS_MATERIALS: ClassMaterialItem[] = [
  {
    id: 'mat-1',
    classId: 'cls-ux01',
    folder: 'Chương 1 · Tư duy thiết kế',
    name: 'Tu_duy_thiet_ke.pdf',
    type: 'pdf',
    sizeLabel: '2,4 MB',
    pages: 12,
    updatedAt: '14/10/2026',
  },
  {
    id: 'mat-2',
    classId: 'cls-ux01',
    folder: 'Chương 1 · Tư duy thiết kế',
    name: 'Mau_phong_van_nguoi_dung.docx',
    type: 'doc',
    sizeLabel: '480 KB',
    updatedAt: '12/10/2026',
  },
  {
    id: 'mat-3',
    classId: 'cls-ux01',
    folder: 'Chương 2 · Wireframe & Prototype',
    name: 'Bo_UI_Kit_NetHoc.zip',
    type: 'zip',
    sizeLabel: '8,6 MB',
    updatedAt: '10/10/2026',
  },
];

export const MOCK_CLASS_MEMBERS: ClassMemberItem[] = [
  {
    id: 'mem-lec',
    name: 'ThS. Trần Quốc Bảo',
    role: 'lecturer',
    email: 'baotq@vku.udn.vn',
  },
  {
    id: 'mem-1',
    name: 'Nguyễn Minh Anh',
    role: 'student',
    code: '23ITB042',
    email: 'anhnm.23itb@vku.udn.vn',
  },
  {
    id: 'mem-2',
    name: 'Trần Hoàng Gia Huy',
    role: 'student',
    code: '23ITB019',
    email: 'huytg.23itb@vku.udn.vn',
  },
  {
    id: 'mem-3',
    name: 'Lê Thảo Vy',
    role: 'student',
    code: '23ITB055',
    email: 'vylt.23itb@vku.udn.vn',
  },
  {
    id: 'mem-4',
    name: 'Phạm Đức Mạnh',
    role: 'student',
    code: '23ITB061',
    email: 'manhpd.23itb@vku.udn.vn',
  },
];

export const MOCK_SESSION_DETAIL: ClassSessionDetail = {
  id: 'ses-today',
  classId: 'cls-ux01',
  className: 'Thiết kế giao diện UX01',
  title: 'Buổi 07 · Tư duy thiết kế & Phỏng vấn người dùng',
  lecturerName: 'ThS. Trần Quốc Bảo',
  dateLabel: 'Thứ Tư · 14/10/2026',
  timeRange: '18:00 – 19:30',
  mode: 'Trực tuyến',
  location: 'Google Meet · Phòng học UX01',
  status: 'upcoming',
  summary:
    'Thực hành 5 bước của Tư duy thiết kế (Empathize → Define → Ideate → Prototype → Test) và review bộ câu hỏi phỏng vấn người dùng theo nhóm.',
  meetingLink: 'https://meet.nethoc.edu.vn/ux01-session-07',
};

export function getClassById(id?: string): MockClass | undefined {
  const classes = useMockDbStore.getState().classes;
  if (!id) return classes[0];
  return classes.find((c) => c.id === id) ?? classes[0];
}
