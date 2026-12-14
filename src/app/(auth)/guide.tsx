import { router } from 'expo-router';
import { BookOpen, CheckSquare, ClipboardList, MessageSquare, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { NetHocColors } from '@/constants/theme';
import { useAuthStore, useToastStore } from '@/store';

const STUDENT_STEPS = [
  {
    tag: 'SẮP ĐẾN HẠN · UX/UI',
    previewTitle: 'Wireframe màn hình đăng nhập',
    previewMeta: 'Hạn nộp: Hôm nay, 20:00 · Chưa nộp',
    title: 'Lớp học của bạn ở đây',
    description: 'Mở tab Lớp học để xem lớp đã tham gia, bảng tin và tài liệu bài giảng.',
    icon: BookOpen,
  },
  {
    tag: 'BÀI TẬP & KIỂM TRA',
    previewTitle: 'Kiểm tra giữa kỳ UX & Design System',
    previewMeta: 'Tự luận, chụp nhiều trang & trắc nghiệm trực tuyến',
    title: 'Nộp bài nhanh, không lo trễ hạn',
    description: 'Theo dõi mọi bài cần làm, đã nộp và kết quả chấm ngay trên tab Bài tập.',
    icon: ClipboardList,
  },
  {
    tag: 'TRAO ĐỔI 2 CHIỀU',
    previewTitle: 'Nhóm lớp UX01 · K7M2QX',
    previewMeta: 'Chat 1-1 với giảng viên & Hỏi đáp theo từng bài học',
    title: 'Kết nối tức thì cùng lớp',
    description: 'Hỏi đáp ngay trong bài giảng và nhận phản hồi nhanh từ giảng viên.',
    icon: MessageSquare,
  },
] as const;

const LECTURER_STEPS = [
  {
    tag: 'QUẢN LÝ LỚP HỌC',
    previewTitle: 'Thiết kế giao diện UX01 · 42 SV',
    previewMeta: 'Tạo lớp, chia sẻ mã K7M2QX & điểm danh nhanh',
    title: 'Quản lý mọi lớp trong một nơi',
    description: 'Mở tab Lớp học để đăng bài giảng, điểm danh và duyệt đơn xin nghỉ.',
    icon: Users,
  },
  {
    tag: 'HÀNG ĐỢI CHẤM BÀI',
    previewTitle: '20 bài tự luận đang chờ chấm',
    previewMeta: 'Chấm điểm, nhận xét & trả nhiều bài cùng lúc',
    title: 'Giao bài và chấm điểm gọn gàng',
    description: 'Sử dụng ngân hàng câu hỏi, theo dõi tiến độ nộp và xuất sổ điểm lớp.',
    icon: CheckSquare,
  },
  {
    tag: 'BÁO CÁO & TRAO ĐỔI',
    previewTitle: 'Phát hiện sớm sinh viên cần quan tâm',
    previewMeta: 'Báo cáo chuyên cần, xuất PDF/Excel & nhắn tin lớp',
    title: 'Đồng hành sát sao cùng sinh viên',
    description: 'Nắm bắt tình hình học tập tức thì và hỗ trợ sinh viên kịp thời.',
    icon: MessageSquare,
  },
] as const;

/**
 * F009 (Hướng dẫn sinh viên · 1..3/3) & F010 (Hướng dẫn giảng viên · 1..3/3)
 */
export default function QuickGuideScreen() {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const role = useAuthStore((s) => s.onboardingDraft.role ?? s.user?.role ?? 'student');
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const showToast = useToastStore((s) => s.show);

  const isLecturer = role === 'lecturer';
  const steps = isLecturer ? LECTURER_STEPS : STUDENT_STEPS;
  const current = steps[step];
  const IconComp = current.icon;
  const isLast = step === steps.length - 1;

  const finishGuide = async () => {
    setSaving(true);
    try {
      await completeOnboarding();
      showToast('Thiết lập hoàn tất! Chào mừng đến với Nét Học.', 'success');
      router.replace(isLecturer ? ROUTES.LECTURER_TABS.HOME : ROUTES.STUDENT_TABS.HOME);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between px-5 pb-5 pt-4">
        <View className="gap-5">
          <View className="flex-row items-center justify-between">
            <Badge
              label={`Hướng dẫn nhanh · ${isLecturer ? 'Giảng viên' : 'Sinh viên'} · ${step + 1} / ${steps.length}`}
              tone="primary"
            />
            <Pressable onPress={() => void finishGuide()}>
              <Text className="text-[13px] font-semibold text-ink-secondary">Bỏ qua</Text>
            </Pressable>
          </View>

          <View className="gap-1.5">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              Sẵn sàng vào lớp!
            </Text>
            <Text className="text-[14px] text-ink-secondary">
              Ba bước nhỏ để bắt đầu {isLecturer ? 'giảng dạy' : 'học tập'} thật dễ dàng.
            </Text>
          </View>

          <View className="rounded-[24px] bg-primary-soft/60 p-5">
            <View className="mb-4 h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <IconComp size={24} color={NetHocColors.white} />
            </View>
            <Card className="gap-1.5">
              <Text className="text-[11px] font-bold tracking-[0.6px] text-primary">
                {current.tag}
              </Text>
              <Text className="text-[16px] font-bold text-ink-primary">{current.previewTitle}</Text>
              <Text className="text-[12px] text-ink-secondary">{current.previewMeta}</Text>
            </Card>
          </View>

          <View className="gap-2">
            <Text className="text-[20px] font-bold text-ink-primary">{current.title}</Text>
            <Text className="text-[14px] leading-[21px] text-ink-secondary">
              {current.description}
            </Text>
          </View>
        </View>

        <View className="gap-4">
          <View className="flex-row items-center justify-center gap-2">
            {steps.map((_, idx) => (
              <View
                key={idx}
                className={
                  idx === step
                    ? 'h-2 w-7 rounded-full bg-primary'
                    : 'h-2 w-2 rounded-full bg-border'
                }
              />
            ))}
          </View>

          <Button
            label={isLast ? 'Vào ứng dụng' : 'Tiếp'}
            loading={saving}
            onPress={() => {
              if (isLast) {
                void finishGuide();
              } else {
                setStep((prev) => prev + 1);
              }
            }}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
