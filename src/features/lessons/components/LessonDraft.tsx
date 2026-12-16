import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { CheckCircle2, FileText } from 'lucide-react-native';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Result } from '@/components/layout/Resource';
import { Button, TextField } from '@/components/ui';
import type { Meta } from '@/components/ui/Attachments';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES as R } from '@/constants/routes';
import { LessonAssignment, type Lesson } from '@/features/classes/components/Content';

import { useClass, type Course } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';

type Chapter = { title: string; _count: { lessons: number } };
type Destination = 'back' | 'preview' | 'publish' | 'media';
const formats = { video: 'Video', reading: 'Bài đọc', pdf: 'PDF' };
const clock = (date: string) =>
  new Date(Date.parse(date) + 7 * 3600000).toISOString().slice(11, 16);

export function LessonDraft() {
  const { classId, id } = useLocalSearchParams<{ classId?: string; id?: string }>();
  const detail = useResource<Lesson>('/lessons/' + id, !!id, undefined, true);
  const cid = detail.data?.chapter.classId ?? classId ?? '';
  const course = useClass(cid);
  const outline = useResource<{ chapters: Chapter[] }>(
    '/classes/' + cid + '/lessons?outline=true&take=1',
    !!cid && !id,
  );
  return (
    <ScreenContainer bottomSafeArea>
      {id && (!detail.data || detail.error) ? (
        <Result query={detail}>{() => null}</Result>
      ) : !cid ? (
        <Button label="Chọn học phần" onPress={() => router.replace(R.LECTURER_LESSONS.MANAGE)} />
      ) : (
        <Result query={course}>
          {(cls) =>
            cls.archived ? (
              <Text>Lớp đã lưu trữ</Text>
            ) : id ? (
              <Editor key={id} course={cls} lesson={detail.data} chapters={[]} />
            ) : (
              <Result query={outline}>
                {(data) => <Editor key={cid} course={cls} chapters={data.chapters} />}
              </Result>
            )
          }
        </Result>
      )}
    </ScreenContainer>
  );
}

function Editor({
  course,
  lesson,
  chapters,
}: {
  course: Course;
  lesson?: Lesson;
  chapters: Chapter[];
}) {
  const [draftId] = useState(() => randomUUID());
  const [saved, setSaved] = useState<Pick<Lesson, 'id' | 'publishAt' | 'updatedAt'> | undefined>(
    lesson,
  );
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [kind, setKind] = useState(lesson?.kind ?? 'video');
  const [description, setDescription] = useState(lesson?.content ?? '');
  const [chapter, setChapter] = useState(lesson?.chapter.title ?? chapters.at(-1)?.title ?? '');
  const [order, setOrder] = useState(
    String(lesson?.order ?? 1 + chapters.reduce((n, c) => n + c._count.lessons, 0)),
  );
  const [assignment, setAssignment] = useState(lesson?.assignment);
  const [settings, setSettings] = useState(false);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const isDraft = !saved?.publishAt;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!saved?.publishAt || Date.parse(saved.publishAt) <= now) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [saved?.publishAt, now]);
  const files = useResource<Meta[]>('/files/lesson/' + saved?.id + '/list', !!saved?.id);
  const file = files.data?.find(
    (f) => f.mime === (kind === 'video' ? 'video/mp4' : 'application/pdf'),
  );
  const valid = !!(
    title.trim() &&
    description.trim() &&
    chapter.trim() &&
    /^[1-9]\d{0,3}$/.test(order)
  );
  const fields = useMemo(
    () => ({
      title: title.trim(),
      content: description.trim(),
      order: Number(order),
      kind,
      assignmentId: assignment?.id ?? null,
    }),
    [title, description, order, kind, assignment],
  );
  const snapshot = JSON.stringify(fields);
  const [last, setLast] = useState(lesson ? snapshot : '');
  const changed = snapshot !== last;
  const dirty = saved ? changed : !!(title.trim() || description.trim() || assignment);
  const save = useWrite<Pick<Lesson, 'id' | 'publishAt' | 'updatedAt'>>(
    saved ? '/lessons/' + saved.id : '/classes/' + course.id + '/lessons',
    undefined,
    saved ? 'patch' : 'post',
  );
  const { mutate, isPending, error } = save;
  const canSave = valid && !isPending;
  const persist = useCallback(
    (next: Destination | null) => {
      if (!canSave) return;
      setDestination(next);
      if (saved && !changed) return;
      const body = saved
        ? { ...fields, expectedUpdatedAt: saved.updatedAt }
        : { ...fields, draftId, chapter: chapter.trim() };
      mutate(body, {
        onSuccess: (row) => {
          setLast(snapshot);
          setSaved(row);
        },
        onError: () => setDestination(null),
      });
    },
    [canSave, changed, chapter, draftId, fields, mutate, saved, snapshot],
  );
  useEffect(() => {
    if (!isDraft || !canSave || !changed || error || leaving || settings || destination) return;
    const timer = setTimeout(() => persist(null), 800);
    return () => clearTimeout(timer);
  }, [canSave, changed, destination, error, isDraft, leaving, persist, settings]);
  usePreventRemove(dirty || isPending, ({ repeat }) => {
    if (!isPending) setLeaving(() => repeat);
  });
  useEffect(() => {
    if (!destination || !saved || changed || isPending) return;
    // Let the navigation guard observe the successful write before leaving.
    const frame = requestAnimationFrame(() => {
      setDestination(null);
      const params = { id: saved.id, classId: course.id };
      if (destination === 'back') {
        if (router.canGoBack()) router.back();
        else
          router.replace({ pathname: R.LECTURER_LESSONS.MANAGE, params: { classId: course.id } });
      } else if (destination === 'preview')
        router.push({ pathname: R.LECTURER_LESSONS.PREVIEW, params });
      else if (destination === 'media' || (kind !== 'reading' && !file))
        router.push({ pathname: R.LECTURER_LESSONS.UPLOAD, params });
      else router.replace({ pathname: R.LECTURER_LESSONS.PUBLISH, params });
    });
    return () => cancelAnimationFrame(frame);
  }, [changed, course.id, destination, file, isPending, kind, saved]);
  const busy = !!destination;
  return (
    <>
      <View className="h-14 flex-row items-center px-5 gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          hitSlop={10}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace(R.LECTURER_LESSONS.MANAGE)
          }
        >
          <Image
            source={require('@/assets/figma/class-back.svg')}
            style={{ width: 24, height: 24 }}
          />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-ink-primary">Tạo bài giảng</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tùy chọn bài giảng"
          hitSlop={10}
          disabled={busy}
          onPress={() => setSettings(true)}
        >
          <Image
            source={require('@/assets/figma/icon-more-vertical.svg')}
            contentFit="contain"
            style={{ width: 24, height: 20 }}
          />
        </Pressable>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 16 }}
      >
        <View className="flex-row h-[25px] items-center justify-between">
          <Text className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] leading-[17px] font-semibold text-ink-secondary">
            {isPending
              ? 'Đang lưu...'
              : isDraft
                ? 'Nháp'
                : saved?.publishAt && Date.parse(saved.publishAt) > now
                  ? 'Hẹn giờ'
                  : 'Đã đăng'}
          </Text>
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            disabled={!canSave || busy}
            onPress={() => persist('preview')}
          >
            <Text className="text-[14px] font-semibold text-primary">Xem trước</Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chương và thứ tự"
          onPress={() => setSettings(true)}
        >
          <Text className="font-sans text-[12px] leading-[17px] text-ink-secondary">
            {course.name} · {chapter.split(' · ')[0] || 'Chọn chương'} · {course.lecturer.fullName}
          </Text>
        </Pressable>
        {!saved && !chapters.length && (
          <TextField
            label="Chương"
            maxLength={160}
            value={chapter}
            editable={!isPending}
            onChangeText={setChapter}
          />
        )}
        <View className="gap-2">
          <Text className="text-[13px] leading-4 font-semibold text-ink-primary">
            Tiêu đề bài giảng *
          </Text>
          <TextInput
            accessibilityLabel="Tiêu đề bài giảng"
            placeholder="Nhập tiêu đề bài giảng"
            maxLength={160}
            editable={!busy}
            value={title}
            onChangeText={setTitle}
            className="h-12 rounded-[12px] border border-border bg-white px-3 font-sans text-[14px] text-ink-primary"
          />
        </View>
        <View className="h-[52px] flex-row gap-1 rounded-full border border-border bg-white p-[3px]">
          {Object.entries(formats).map(([key, label]) => (
            <Pressable
              key={key}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ selected: kind === key }}
              className={
                'flex-1 items-center justify-center rounded-full ' +
                (kind === key ? 'bg-primary' : '')
              }
              onPress={() => {
                if (kind === key && kind !== 'reading' && canSave) persist('media');
                else setKind(key);
              }}
            >
              <Text
                className={
                  'text-[14px] font-semibold ' + (kind === key ? 'text-white' : 'text-ink-primary')
                }
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View className="gap-2">
          <Text className="text-[13px] leading-[18px] font-semibold text-ink-primary">
            Mô tả bài giảng
          </Text>
          <TextInput
            accessibilityLabel="Mô tả bài giảng"
            multiline
            textAlignVertical="top"
            maxLength={10000}
            editable={!busy}
            value={description}
            onChangeText={setDescription}
            placeholder="Nhập nội dung bài giảng"
            className="h-[128px] rounded-[12px] border border-border bg-white p-3 font-sans text-[14px] leading-5 text-ink-primary"
          />
        </View>
        {kind !== 'reading' &&
          (files.error ? (
            <Result query={files}>{() => null}</Result>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tải lên nội dung"
              disabled={!canSave || busy}
              onPress={() => persist('media')}
              className="min-h-[63px] flex-row items-center gap-3 rounded-[12px] bg-primary-soft px-3"
            >
              {kind === 'video' ? (
                <Image
                  source={require('@/assets/figma/icon-video-gray.svg')}
                  style={{ width: 24, height: 24 }}
                />
              ) : (
                <FileText color="#afafaf" size={24} />
              )}
              <View className="flex-1 gap-1">
                <Text
                  numberOfLines={1}
                  className="text-[14px] leading-[18px] font-semibold text-ink-primary"
                >
                  {file?.filename ?? (file ? title : 'Tải lên nội dung')}
                </Text>
                <Text className="font-sans text-[12px] leading-[17px] text-ink-secondary">
                  {file
                    ? (file.durationSeconds
                        ? Math.ceil(file.durationSeconds / 60) + ' phút · '
                        : '') +
                      (file.size >= 1048576
                        ? Math.ceil(file.size / 1048576) + ' MB'
                        : Math.ceil(file.size / 1024) + ' KB') +
                      ' · Đã tải lên'
                    : kind === 'video'
                      ? 'Video MP4'
                      : 'Tài liệu PDF'}
                </Text>
              </View>
              <Image
                source={require('@/assets/figma/icon-pencil-gray.svg')}
                style={{ width: 24, height: 24 }}
              />
            </Pressable>
          ))}
        <View pointerEvents={busy ? 'none' : 'auto'}>
          <LessonAssignment classId={course.id} value={assignment} change={setAssignment} />
        </View>
        {error ? (
          <View className="gap-2">
            <Text accessibilityRole="alert" className="text-danger">
              {errorMessage(error)}
            </Text>
            <Button
              label="Thử lại"
              variant="outline"
              disabled={!canSave}
              onPress={() => persist(null)}
            />
          </View>
        ) : (
          <View className="min-h-6 flex-row items-center gap-2">
            {isPending ? (
              <ActivityIndicator size="small" color="#afafaf" />
            ) : saved && !changed ? (
              <CheckCircle2 color="white" fill="#afafaf" size={24} />
            ) : null}
            <Text className="flex-1 font-sans text-[12px] leading-[17px] text-ink-secondary">
              {isPending
                ? 'Đang lưu thay đổi, vui lòng chờ...'
                : !valid
                  ? 'Điền chương, thứ tự, tiêu đề và nội dung để lưu.'
                  : saved && !changed
                    ? 'Đã lưu lúc ' +
                      clock(saved.updatedAt) +
                      (isDraft ? ' · Chỉ giảng viên nhìn thấy' : '')
                    : isDraft
                      ? 'Chưa lưu thay đổi'
                      : 'Lưu thay đổi sẽ cập nhật bài đã đăng hoặc hẹn giờ.'}
            </Text>
          </View>
        )}
      </ScrollView>
      <View className="flex-row items-center gap-2.5 px-5 pt-3 pb-[44px]">
        <View style={{ flex: 0.7 }}>
          <Button
            label={isPending ? 'Đang lưu...' : isDraft ? 'Lưu nháp' : 'Lưu thay đổi'}
            disabled={!canSave || busy}
            variant="outline"
            size="md"
            className="rounded-full"
            style={{
              borderRadius: 26,
              paddingHorizontal: 3,
              opacity: isPending || canSave ? 1 : 0.5,
            }}
            onPress={() => persist('back')}
          />
        </View>
        <View className="flex-1">
          <Button
            label="Tiếp tục đăng"
            style={{
              borderRadius: 26,
              paddingHorizontal: 4,
              ...(isPending ? { opacity: 1, backgroundColor: '#afafaf' } : {}),
            }}
            textClassName={isPending ? 'text-ink-secondary' : undefined}
            disabled={!canSave || busy || files.isLoading || !!files.error}
            onPress={() => persist('publish')}
          />
        </View>
      </View>
      <BottomSheet
        visible={settings}
        title="Chương và thứ tự"
        scrollable
        onClose={() => setSettings(false)}
      >
        <View className="gap-3">
          {!saved &&
            chapters.map((c) => (
              <Button
                key={c.title}
                label={c.title}
                variant="ghost"
                onPress={() => setChapter(c.title)}
              />
            ))}
          <TextField
            label="Chương"
            editable={!saved && !isPending}
            value={chapter}
            maxLength={160}
            onChangeText={setChapter}
          />
          <TextField
            label="Thứ tự"
            keyboardType="number-pad"
            maxLength={4}
            value={order}
            onChangeText={setOrder}
          />
          {saved?.publishAt && (
            <>
              <Text className="font-sans text-[13px] leading-5 text-ink-secondary">
                Chuyển về bản nháp sẽ ẩn bài này khỏi lớp hiện tại và hủy lịch đăng.
              </Text>
              <Button
                label="Chuyển về bản nháp"
                variant="outline"
                disabled={changed || isPending}
                onPress={() => {
                  setSettings(false);
                  mutate(
                    { publishAt: null, expectedUpdatedAt: saved.updatedAt },
                    { onSuccess: (row) => setSaved(row) },
                  );
                }}
              />
            </>
          )}
          <Button
            label="Xong"
            disabled={!chapter.trim() || !/^[1-9]\d{0,3}$/.test(order)}
            onPress={() => setSettings(false)}
          />
        </View>
      </BottomSheet>
      <BottomSheet
        visible={!!leaving}
        title="Bỏ thay đổi chưa lưu?"
        onClose={() => setLeaving(null)}
      >
        <Button label="Tiếp tục chỉnh sửa" onPress={() => setLeaving(null)} />
        <Button label="Bỏ thay đổi" variant="ghost" onPress={() => leaving?.()} />
      </BottomSheet>
    </>
  );
}
