import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { Image } from 'expo-image';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Square,
  SquareCheck,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ScreenContainer } from '@/components/layout';
import { Result } from '@/components/layout/Resource';
import { Button } from '@/components/ui';
import type { Meta } from '@/components/ui/Attachments';
import { ROUTES as R } from '@/constants/routes';
import { iso, type Lesson } from '@/features/classes/components/Content';
import { useClass, useClasses, type Course } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';

type Publication = {
  targets: { classId: string; lessonId: string; name: string; students: number }[];
  publishAt: string;
  scheduled: boolean;
  notifyStudents: boolean;
};
function dateParts(date: string) {
  const local = new Date(Date.parse(date) + 7 * 3600000).toISOString();
  return [local.slice(0, 10).split('-').reverse().join('/'), local.slice(11, 16)];
}

export function LessonPublication() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = useResource<Lesson>('/lessons/' + id, !!id, undefined, true);
  const course = useClass(lesson.data?.chapter.classId ?? '');
  const files = useResource<Meta[]>('/files/lesson/' + id + '/list', !!id, undefined, true);
  return (
    <ScreenContainer bottomSafeArea>
      {id ? (
        <Result query={lesson}>
          {(item) => (
            <Result query={course}>
              {(source) =>
                files.error || files.isLoading ? (
                  <Result query={files}>{() => null}</Result>
                ) : (
                  <Publish key={item.id} lesson={item} source={source} files={files.data ?? []} />
                )
              }
            </Result>
          )}
        </Result>
      ) : (
        <Button label="Chọn bài giảng" onPress={() => router.replace(R.LECTURER_LESSONS.MANAGE)} />
      )}
    </ScreenContainer>
  );
}

function Publish({ lesson, source, files }: { lesson: Lesson; source: Course; files: Meta[] }) {
  const [skip, page] = useState(0);
  const groups = useClasses('', skip, false);
  const [selected, select] = useState([source]);
  const initial = lesson.publishAt ? dateParts(lesson.publishAt) : ['', ''];
  const [schedule, setSchedule] = useState(
    () => !!lesson.publishAt && Date.parse(lesson.publishAt) > Date.now(),
  );
  const [day, setDay] = useState(initial[0]);
  const [time, setTime] = useState(initial[1] || '07:00');
  const [notify, setNotify] = useState(lesson.notifyStudents ?? true);
  const [invalid, showInvalid] = useState('');
  const [success, showSuccess] = useState<Publication>();
  const task = useWrite<Publication>('/lessons/' + lesson.id + '/publish', showSuccess);
  const pending = task.isPending;
  usePreventRemove(pending, () => {});
  const primary = files.find(
    (file) => file.mime === (lesson.kind === 'video' ? 'video/mp4' : 'application/pdf'),
  );
  const summary =
    lesson.kind === 'reading'
      ? 'Bài đọc'
      : lesson.kind === 'pdf'
        ? 'PDF'
        : 'Video' +
          (primary?.durationSeconds
            ? ' · ' + Math.ceil(primary.durationSeconds / 60) + ' phút'
            : '');
  const context = lesson.chapter.title.split(' · ')[0] + ' · ' + source.lecturer.fullName;
  const edit = () =>
    router.dismissTo({
      pathname: R.LECTURER_LESSONS.CREATE,
      params: { id: lesson.id, classId: source.id },
    });
  const manage = (classId: string) =>
    router.dismissTo({ pathname: R.LECTURER_LESSONS.MANAGE, params: { classId } });
  const header = (
    <View className="h-14 flex-row gap-3 items-center px-5">
      <Pressable
        accessibilityLabel="Quay lại"
        accessibilityRole="button"
        disabled={pending}
        hitSlop={10}
        onPress={() => (success ? manage(source.id) : edit())}
      >
        <Image
          source={require('@/assets/figma/class-back.svg')}
          style={{ width: 24, height: 24 }}
        />
      </Pressable>
      <Text className="font-semibold text-[14px] text-ink-primary">Tạo bài giảng</Text>
    </View>
  );
  if (success) {
    const [date, clock] = dateParts(success.publishAt);
    return (
      <>
        {header}
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 20 }}>
          <View className="w-[72px] h-[72px] rounded-full items-center justify-center bg-primary-soft">
            <CheckCircle2 size={36} color="white" fill="#2563eb" />
          </View>
          <Text className="text-[24px] font-bold leading-[30px] text-ink-primary">
            {success.scheduled ? 'Đã hẹn giờ đăng bài giảng' : 'Đã đăng bài giảng'}
          </Text>
          <Text className="font-sans text-[14px] leading-5 text-ink-secondary">
            {success.scheduled
              ? 'Bài giảng sẽ tự động đăng lúc ' +
                clock +
                ' ngày ' +
                date +
                ' cho các nhóm đã chọn.'
              : 'Bài giảng đã được đăng cho các nhóm đã chọn.'}
          </Text>
          <View className="gap-3 rounded-[20px] bg-primary-soft p-4">
            <Text className="px-2 py-1.5 text-primary font-semibold text-[12px] leading-[17px]">
              {success.scheduled ? 'Đã hẹn giờ' : 'Đã đăng'}
            </Text>
            <Text className="text-[18px] font-semibold leading-[22px] text-ink-primary">
              {lesson.title}
            </Text>
            <Text className="text-[12px] leading-[17px] font-sans text-ink-secondary">
              {context}
            </Text>
            {['Nội dung', ...success.targets.map(() => 'Lớp nhận bài')].map((label, i) => (
              <View key={i} className="flex-row gap-3">
                <Text className="text-[12px] font-sans leading-[17px] text-ink-secondary">
                  {i > 1 ? '' : label}
                </Text>
                <Text className="flex-1 text-right text-[14px] leading-[18px] font-semibold text-ink-primary">
                  {i === 0 ? summary : success.targets[i - 1].name}
                </Text>
              </View>
            ))}
          </View>
          <Text className="text-[12px] font-sans leading-[17px] text-ink-secondary">
            {!success.notifyStudents
              ? 'Không gửi thông báo cho sinh viên.'
              : success.scheduled
                ? 'Sinh viên sẽ nhận thông báo khi bài giảng được đăng.'
                : 'Đã đăng bài giảng và bật thông báo cho sinh viên.'}
          </Text>
        </ScrollView>
        <View className="gap-2.5 px-5 pb-[44px]">
          <Button label="Xem bài giảng" onPress={() => manage(success.targets[0].classId)} />
          <Button
            label="Về quản lý bài giảng"
            variant="outline"
            onPress={() => manage(source.id)}
          />
        </View>
      </>
    );
  }
  const total = selected.reduce((n, c) => n + c._count.enrollments, 0);
  const canPost =
    selected.length > 0 && !source.archived && (lesson.kind === 'reading' || !!primary);
  function submit() {
    const publishAt = schedule ? iso(day.split('/').reverse().join('-') + 'T' + time) : undefined;
    if (schedule && (!publishAt || Date.parse(publishAt) <= Date.now()))
      return showInvalid('Chọn ngày và giờ trong tương lai (giờ Việt Nam).');
    showInvalid('');
    task.mutate({
      classIds: selected.map((c) => c.id),
      notifyStudents: notify,
      publishAt,
      expectedUpdatedAt: lesson.updatedAt,
    });
  }
  return (
    <>
      <View className="pt-11" pointerEvents="none" accessibilityElementsHidden>
        {header}
        <View className="px-5 pt-5 gap-3">
          <View className="flex-row items-center justify-between h-[25px]">
            <Text className="bg-slate-100 px-2 py-1 text-[12px] font-semibold text-ink-secondary">
              {lesson.publishAt ? 'Đã lưu' : 'Nháp'}
            </Text>
            <Text className="text-primary text-[14px] font-semibold">Xem trước</Text>
          </View>
          <Text className="font-sans text-[12px] leading-[17px] text-ink-secondary">
            {source.name} · {context}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        disabled={pending}
        onPress={edit}
        className="absolute inset-0"
        style={{ backgroundColor: 'rgba(15,23,42,0.38)' }}
      />
      <View
        className="absolute bottom-0 left-0 right-0 rounded-t-[32px] bg-white px-5 pt-5 pb-[44px] gap-4"
        style={{ maxHeight: '92%' }}
      >
        <View className="self-center h-1 w-10 rounded-full bg-border" />
        <Text className="text-[24px] leading-[30px] font-bold text-ink-primary">
          Đăng &amp; hẹn giờ
        </Text>
        <Text className="text-[14px] leading-5 font-sans text-ink-secondary">
          {lesson.title} · {summary}
        </Text>
        <Text className="text-[14px] leading-[18px] font-semibold text-ink-primary">
          Chọn nhóm đăng · Đã chọn {selected.length} nhóm
        </Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          contentContainerStyle={{ gap: 10 }}
        >
          <Result query={groups}>
            {(rows) => (
              <ScrollView
                nestedScrollEnabled
                style={{ maxHeight: 152 }}
                contentContainerStyle={{ gap: 4 }}
              >
                {rows
                  .slice()
                  .sort((a, b) =>
                    a.id === source.id
                      ? -1
                      : b.id === source.id
                        ? 1
                        : Number(!a.name.startsWith(source.name.split(' – ')[0])) -
                            Number(!b.name.startsWith(source.name.split(' – ')[0])) ||
                          a.name.localeCompare(b.name, 'vi'),
                  )
                  .map((c) => {
                    const checked = selected.some((s) => s.id === c.id);
                    const Mark = checked ? SquareCheck : Square;
                    return (
                      <Pressable
                        key={c.id}
                        accessibilityRole="checkbox"
                        accessibilityLabel={c.name}
                        accessibilityState={{ checked }}
                        disabled={pending || (!checked && selected.length >= 50)}
                        onPress={() =>
                          select(checked ? selected.filter((s) => s.id !== c.id) : [...selected, c])
                        }
                        className="min-h-[48px] items-center flex-row gap-3 px-3"
                      >
                        <Mark size={22} color={checked ? '#2563eb' : '#475569'} />
                        <Text className="flex-1 text-[14px] leading-[18px] font-semibold text-ink-primary">
                          {c.name} · {c._count.enrollments} sinh viên
                        </Text>
                      </Pressable>
                    );
                  })}
              </ScrollView>
            )}
          </Result>
          {skip > 0 && (
            <Button label="Trang trước" variant="ghost" onPress={() => page(skip - 50)} />
          )}
          {groups.data?.length === 50 && (
            <Button label="Trang sau" variant="ghost" onPress={() => page(skip + 50)} />
          )}
          <Text className="text-[14px] leading-[18px] font-semibold text-ink-primary">
            Thời điểm đăng
          </Text>
          <View className="flex-row gap-6">
            {['Đăng ngay', 'Hẹn giờ'].map((label, i) => {
              const chosen = schedule === (i === 1);
              const Radio = chosen ? CircleDot : Circle;
              return (
                <Pressable
                  key={label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: chosen }}
                  hitSlop={7}
                  disabled={pending}
                  onPress={() => {
                    setSchedule(i === 1);
                    showInvalid('');
                  }}
                  className="h-6 flex-row items-center gap-2"
                >
                  <Radio size={22} color={chosen ? '#2563eb' : '#475569'} />
                  <Text className="text-[14px] font-sans text-ink-primary">{label}</Text>
                </Pressable>
              );
            })}
          </View>
          {schedule && (
            <View className="flex-row gap-2">
              <View className="flex-1 h-[52px] rounded-[12px] flex-row items-center border border-border px-3 gap-2">
                <CalendarDays color="#afafaf" size={16} style={{ flexShrink: 0 }} />
                <TextInput
                  accessibilityLabel="Ngày đăng"
                  placeholder="DD/MM/YYYY"
                  maxLength={10}
                  editable={!pending}
                  value={day}
                  onChangeText={(value) => {
                    setDay(value);
                    showInvalid('');
                  }}
                  className="flex-1 min-w-0 text-[14px] font-sans text-ink-primary"
                />
              </View>
              <View className="flex-1 h-[52px] rounded-[12px] flex-row items-center border border-border px-3 gap-2">
                <Clock color="#afafaf" size={16} style={{ flexShrink: 0 }} />
                <TextInput
                  accessibilityLabel="Giờ đăng"
                  placeholder="HH:mm"
                  maxLength={5}
                  editable={!pending}
                  value={time}
                  onChangeText={(value) => {
                    setTime(value);
                    showInvalid('');
                  }}
                  className="flex-1 min-w-0 text-[14px] font-sans text-ink-primary"
                />
              </View>
            </View>
          )}
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Gửi thông báo cho sinh viên"
            accessibilityState={{ checked: notify }}
            disabled={pending}
            onPress={() => setNotify(!notify)}
            className="h-11 px-3 gap-3 flex-row items-center"
          >
            <View
              className="w-11 h-6 p-[2px] rounded-full"
              style={{
                backgroundColor: notify ? '#2563eb' : '#e2e8f0',
                alignItems: notify ? 'flex-end' : 'flex-start',
              }}
            >
              <View className="w-5 h-5 bg-white rounded-full" />
            </View>
            <Text className="flex-1 text-[14px] font-semibold text-ink-primary">
              Gửi thông báo cho sinh viên
            </Text>
          </Pressable>
          <Text className="text-[12px] leading-[17px] font-sans text-ink-secondary">
            {notify
              ? 'Thông báo tới ' + total + ' sinh viên khi bài được đăng.'
              : 'Không gửi thông báo cho sinh viên.'}
          </Text>
          {lesson.assignment && selected.some((c) => c.id !== source.id) && (
            <Text className="text-[12px] text-ink-secondary">
              Bài tập đi kèm chỉ áp dụng cho lớp gốc.
            </Text>
          )}
          {!canPost && (
            <Text className="text-danger">
              {selected.length
                ? 'Kiểm tra nội dung và trạng thái lớp.'
                : 'Chọn ít nhất một nhóm lớp.'}
            </Text>
          )}
          {!!(invalid || task.error) && (
            <Text accessibilityRole="alert" className="text-danger">
              {invalid || errorMessage(task.error)}
            </Text>
          )}
        </ScrollView>
        <Button
          size="md"
          label={(schedule ? 'Hẹn giờ đăng' : 'Đăng') + ' cho ' + selected.length + ' nhóm'}
          disabled={!canPost}
          loading={pending}
          onPress={submit}
          style={{ borderRadius: 24 }}
        />
      </View>
    </>
  );
}
