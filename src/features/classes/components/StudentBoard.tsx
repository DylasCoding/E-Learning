import { ClassCover } from './ClassCover';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/layout';
import { TabItems } from '@/components/layout/NetHocTabBar';
import { go, Hint, Result } from '@/components/layout/Resource';
import { Button } from '@/components/ui';
import { ROUTES as R } from '@/constants/routes';
import { errorMessage } from '@/services/api/query';
import { useResource, useWrite } from '@/services/api/resources';
import { useToastStore } from '@/store/useToastStore';
import { useClass } from '../services';

type Post = {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  publishAt: string;
  _count: { comments: number };
};

export function ClassHeader({ title, options, back }: { title: string; options?: () => void; back?: () => void }) {
  return (
    <View className="h-[56px] flex-row items-center gap-[12px] px-[20px]">
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" hitSlop={10}
        onPress={back ?? (() => router.canGoBack() ? router.back() : router.replace(R.STUDENT_TABS.CLASSES))}>
        <Image source={require('@/assets/figma/icon-back.svg')} style={{ width: 24, height: 24 }} />
      </Pressable>
      <Text className="flex-1 text-[14px] font-semibold text-ink-primary">{title}</Text>
      {options && <Pressable accessibilityRole="button" accessibilityLabel="Tùy chọn lớp học"
        className="w-[24px] items-center" hitSlop={10} onPress={options}>
        <Image source={require('@/assets/figma/class-options.svg')} style={{ width: 4, height: 20 }} />
      </Pressable>}
    </View>
  );
}

export function ClassSearch({ title, name, placeholder, value, change }: {
  title: string; name: string; placeholder: string; value: string; change: (text: string) => void;
}) {
  return <>
    <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">{title}</Text>
    <Text className="text-[14px] leading-[20px] text-ink-secondary">{name}</Text>
    <View className="h-[48px] flex-row items-center gap-[8px] rounded-[12px] border border-border bg-surface px-[12px]">
      <Image source={require('@/assets/figma/class-search.svg')} style={{ width: 20, height: 20 }} />
      <TextInput value={value} onChangeText={change} maxLength={120} placeholder={placeholder}
        accessibilityLabel={placeholder} className="h-full flex-1 text-[14px] text-ink-primary" placeholderTextColor="#0f172a" />
    </View>
  </>;
}

export function ClassLoading({ title }: { title: string }) {
  return <View className="gap-[20px]">
    <View className="min-h-[96px] flex-row items-center gap-3 rounded-[20px] bg-surface px-5">
      <ActivityIndicator size={28} color="#2563eb" />
      <View className="flex-1 gap-1">
        <Text className="text-[14px] font-medium leading-5 text-ink-primary">{title}</Text>
        <Text className="text-[12px] leading-[17px] text-ink-secondary">Vui lòng đợi trong giây lát...</Text>
      </View>
    </View>
    {[140, 180, 140].map((height, i) =>
      <View key={i} style={{ height }} className="gap-[14px] rounded-[20px] bg-surface p-4">
        <View className="h-4 w-2/3 rounded-full bg-border" />
        <View className="h-3 w-11/12 rounded-full bg-slate-100" />
        <View className="h-3 w-4/5 rounded-full bg-slate-100" />
      </View>)}
  </View>;
}

export function EmptyClassCard({ title, body, action, open }: {
  title: string; body: string; action: string; open: () => void;
}) {
  return <View className="mt-[64px] items-center gap-[12px] rounded-[16px] bg-surface p-[24px]">
    <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-primary-soft">
      <Image source={require('@/assets/figma/tab-class-active.svg')} style={{ width: 24, height: 24 }} />
    </View>
    <Text className="text-center text-[18px] font-bold leading-[26px] text-ink-primary">{title}</Text>
    <Text className="text-center text-[14px] leading-[20px] text-ink-secondary">{body}</Text>
    <Button label={action} onPress={open} />
  </View>;
}

export function ClassPerson() {
  return <View className="h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-primary-soft">
    <Image source={require('@/assets/figma/class-person.svg')} style={{ width: 15, height: 20 }} />
  </View>;
}

const tabs = [
  ['index', 'Trang chủ', R.STUDENT_TABS.HOME],
  ['classes', 'Lớp học', R.STUDENT_TABS.CLASSES],
  ['assignments', 'Bài tập', R.STUDENT_TABS.ASSIGNMENTS],
  ['messages', 'Tin nhắn', R.STUDENT_TABS.MESSAGES],
  ['profile', 'Cá nhân', R.STUDENT_TABS.PROFILE],
] as const;

export function StudentClassTabs({ active = 1 }: { active?: number }) {
  const insets = useSafeAreaInsets();
  return <TabItems stacked bottom={Platform.OS === 'web' ? 28 : insets.bottom} active={active}
      items={tabs.map(([name, label, path]) => ({ name, label, navigate: () => router.replace(path) }))} />;
}

export function StudentBoard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = useClass(id);
  const [skip, setSkip] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const posts = useResource<Post[]>('/classes/' + id + '/announcements?skip=' + skip, !!id, 30000);
  const leave = useWrite('/classes/' + id + '/leave', () => {
    setConfirm(false);
    useToastStore.getState().show('Đã rời khỏi lớp ' + course.data?.name, 'info');
    router.replace({ pathname: R.STUDENT_TABS.CLASSES, params: { left: 'true' } });
  });
  const close = () => { if (!leave.isPending) setConfirm(false); };
  const lessons = () => go(R.STUDENT_LESSONS.LIST, undefined, { classId: id });
  return <ScreenContainer>
    <ClassHeader title="Bảng tin lớp" options={course.data && !course.data.archived ? () => {
      leave.reset();
      setConfirm(true);
    } : undefined} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 20 }}>
      <Result query={course}>{(c) => <>
        <ClassCover coverId={c.coverId} source={confirm ? require('@/assets/figma/lecturer-class-cover.png') : require('@/assets/figma/class-cover-1.png')}
          style={{ width: '100%', height: 148, borderRadius: 20 }} contentFit="cover" />
        <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">{c.name}</Text>
        <Text className="text-[14px] leading-[20px] text-ink-secondary">GV {c.lecturer.fullName} · {c._count.enrollments} sinh viên</Text>
        <View className="flex-row">
          {[
            { label: 'Bảng tin', open: () => void posts.refetch() },
            { label: 'Bài học', open: lessons },
            { label: 'Bài tập', open: () => go(R.STUDENT_TABS.ASSIGNMENTS, undefined, { classId: id }) },
            { label: 'Thành viên', open: () => go(R.STUDENT_CLASS.MEMBERS, id) },
          ].map(({ label, open }, index) => (
            <Pressable key={label} onPress={open} accessibilityRole="button"
              className={index === 0 ? 'flex-1 items-center border-b-[3px] border-primary py-[12px]' : 'flex-1 items-center border-b border-border py-[12px]'}>
              <Text className={index === 0 ? 'text-[12px] font-semibold text-primary' : 'text-[12px] text-ink-secondary'}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {posts.isLoading ? <ClassLoading title="Đang tải bài đăng" /> : posts.data?.length === 0 && !posts.error ? (
          <EmptyClassCard title="Bảng tin đang chờ bạn" action="Xem bài học" open={lessons}
            body="Thông báo và chia sẻ của giảng viên sẽ xuất hiện tại đây. Bạn vẫn có thể xem các bài học của lớp." />
        ) : <Result query={posts}>{(rows) => rows.map((post) => (
          <Pressable key={post.id} onPress={() => go(R.STUDENT_CLASS.ANNOUNCEMENT, post.id)}
            className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            {post.pinned && <Text className="self-start rounded-full bg-primary-soft px-[10px] py-[6px] text-[11px] font-semibold text-primary">Đã ghim</Text>}
            <View className="flex-row items-center gap-[12px]">
              <ClassPerson />
              <View className="flex-1 gap-1">
                <Text className="text-[14px] font-semibold leading-[20px] text-ink-primary">{c.lecturer.fullName}</Text>
                <Text className="text-[12px] text-ink-secondary">{new Date(post.publishAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })}</Text>
              </View>
              <Text className="text-primary">•••</Text>
            </View>
            <Text className="text-[18px] font-semibold leading-[26px] text-ink-primary">{post.title}</Text>
            <Text className="text-[14px] leading-[20px] text-ink-primary">{post.content}</Text>
            <Text className="text-[12px] leading-[17px] text-primary">{post._count.comments} bình luận · Xem thông báo →</Text>
          </Pressable>
        ))}</Result>}
        {skip > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />}
        {posts.data?.length === 50 && <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />}
        <Pressable onPress={() => go(R.STUDENT_CLASS.MATERIALS, id)} hitSlop={8}>
          <Text className="text-[12px] text-primary">Tài liệu lớp →</Text>
        </Pressable>
        <View className="flex-row justify-between">
          <Button fullWidth={false} variant="ghost" label="Điểm danh" onPress={() => go(R.STUDENT_GRADES.ATTENDANCE, undefined, { classId: id })} />
          <Button fullWidth={false} variant="ghost" label="Kết quả học tập" onPress={() => go(R.STUDENT_GRADES.CLASS_DETAIL, id)} />
        </View>
      </>}</Result>
    </ScrollView>
    <StudentClassTabs />
    <Modal visible={confirm} transparent animationType="fade" onRequestClose={close}>
      <View className="flex-1 items-center justify-center bg-[#0f172a]/50 px-[20px]">
        <View className="w-full max-w-[350px] gap-[16px] rounded-[16px] bg-surface p-[24px]">
          <View className="flex-row items-center gap-[12px]">
            <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-danger-soft">
              <Image source={require('@/assets/figma/class-remove.svg')} style={{ width: 17, height: 20 }} />
            </View>
            <Text className="text-[18px] font-bold text-ink-primary">Rời lớp học này?</Text>
          </View>
          <Text className="text-[14px] leading-[20px] text-ink-secondary">Bạn sẽ mất quyền truy cập bài học, bài tập và tài liệu của lớp {course.data?.name}. Tiến độ đã học vẫn được lưu.</Text>
          {leave.error && <Hint>{errorMessage(leave.error)}</Hint>}
          <View className="flex-row gap-[12px]">
            <View className="flex-1"><Button label="Hủy" variant="outline" disabled={leave.isPending} onPress={close} /></View>
            <View className="flex-1"><Button label="Rời lớp" variant="danger" loading={leave.isPending} onPress={() => leave.mutate({})} /></View>
          </View>
        </View>
      </View>
    </Modal>
  </ScreenContainer>;
}
