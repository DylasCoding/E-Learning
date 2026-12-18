import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { CheckCircle2, Clock, Download, Eye, Play } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout';
import { Action, Result, go } from '@/components/layout/Resource';
import { Button, TextField } from '@/components/ui';
import { Attachments, type Meta } from '@/components/ui/Attachments';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES as R } from '@/constants/routes';
import type { Lesson } from '@/features/classes/components/Content';
import { useClass } from '@/features/classes/services';
import { errorMessage } from '@/services/api/query';
import { useResource, useWrite } from '@/services/api/resources';
import { PortraitPlayer } from './PortraitPlayer';
import { PdfDocument } from './PdfDocument';

type Outline = {
  chapters: { _count: { lessons: number } }[];
  rows: (Pick<Lesson, 'id' | 'title' | 'order' | 'kind'> & { durationSeconds?: number | null })[];
};
const number = (n: number) => String(n).padStart(2, '0');
export function LessonPreview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = useResource<Lesson>('/lessons/' + id, !!id, undefined, true);
  return (
    <ScreenContainer bottomSafeArea>
      {id ? (
        <Result query={lesson}>{(item) => <Preview key={id} lesson={item} />}</Result>
      ) : (
        <Button label="Chọn bài giảng" onPress={() => router.replace(R.LECTURER_LESSONS.MANAGE)} />
      )}
    </ScreenContainer>
  );
}
function Preview({ lesson: l }: { lesson: Lesson }) {
  const classId = l.chapter.classId;
  const course = useClass(classId);
  const [skip, page] = useState(0);
  const outline = useResource<Outline>(
    '/classes/' + classId + '/lessons?outline=true&preview=' + l.id + '&skip=' + skip,
  );
  const files = useResource<Meta[]>('/files/lesson/' + l.id + '/list');
  const [materials, showMaterials] = useState(false);
  const [notes, showNotes] = useState(false);
  const [input, type] = useState('');
  const [duration, setDuration] = useState(0);
  const toggle = useRef<(() => void) | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const time = useRef<number | undefined>(0);
  const add = useWrite('/lessons/' + l.id + '/preview-notes', () => type(''));
  const done = () => router.dismissTo({ pathname: R.LECTURER_LESSONS.MANAGE, params: { classId } });
  const count = outline.data?.chapters.reduce((n, c) => n + c._count.lessons, 0);
  const pdf = files.data?.find((f) => f.mime === 'application/pdf');
  const total = files.data?.filter((f) => f.mime !== 'video/mp4').length;
  const current = number(l.order) + '. ' + l.title;
  const labels = ['Bài giảng (' + (count ?? '…') + ')', 'Ghi chú (' + l.notes.length + ')'];
  return (
    <>
      <View className="h-9 flex-row items-center gap-2 bg-primary-soft px-5">
        <Eye size={22} color="#afafaf" />
        <Text className="flex-1 text-[12px] font-semibold text-primary">Đang xem trước</Text>
        {course.data?.archived === false && (
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() =>
              router.push({ pathname: R.LECTURER_LESSONS.CREATE, params: { id: l.id, classId } })
            }
          >
            <Text className="text-[14px] font-semibold text-primary">Sửa</Text>
          </Pressable>
        )}
      </View>
      <View className="h-12 flex-row items-center gap-3 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          hitSlop={10}
          onPress={() => (router.canGoBack() ? router.back() : done())}
        >
          <Image
            source={require('@/assets/figma/class-back.svg')}
            style={{ width: 24, height: 24 }}
          />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-ink-primary">
          {course.data?.name}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tài liệu bài giảng"
          hitSlop={10}
          onPress={() => showMaterials(true)}
        >
          <Download size={23} color="#475569" />
        </Pressable>
      </View>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 42 }}
      >
        {course.error && <Result query={course}>{() => null}</Result>}
        {l.kind === 'video' ? (
          <PortraitPlayer
            id={l.id}
            position={time}
            resume={0}
            onDuration={setDuration}
            preview={{ chapter: l.chapter.title, toggle }}
          />
        ) : (
          <Text className="px-5 pt-3.5 text-[12px] leading-[17px] font-semibold uppercase text-primary">
            {l.chapter.title}
          </Text>
        )}
        <View className="gap-2 px-5 pt-2 pb-3.5">
          <Text className="text-[24px] leading-[30px] font-bold text-ink-primary">{current}</Text>
          <View className="flex-row items-center gap-2">
            <Text className="flex-1 font-sans text-[12px] leading-[17px] text-ink-secondary">
              {course.data?.lecturer.fullName}
            </Text>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => showMaterials(true)}>
              <Text className="text-[12px] font-semibold text-primary">
                {total ?? '…'} tài liệu ↗
              </Text>
            </Pressable>
          </View>
          {files.error && <Result query={files}>{() => null}</Result>}
          {l.kind === 'pdf' && pdf ? (
            <PdfDocument
              file={pdf}
              title={l.title}
              lesson={current}
              course={course.data?.name}
              author={course.data?.lecturer.fullName}
              onBack={done}
            />
          ) : (
            l.kind !== 'video' && (
              <Text className="font-sans text-[16px] leading-6 text-ink-primary">{l.content}</Text>
            )
          )}
        </View>
        <View className="h-[44px] flex-row pt-2">
          {labels.map((label, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              onPress={() => showNotes(i === 1)}
              className={
                'flex-1 items-center justify-center ' +
                (notes === (i === 1) ? 'border-b-[3px] border-primary' : 'border-b border-border')
              }
            >
              <Text
                className={
                  'text-[16px] font-semibold ' +
                  (notes === (i === 1) ? 'text-primary' : 'text-[#8a8a8a]')
                }
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View className="px-5 pt-3 gap-2">
          {notes ? (
            <View className="gap-3">
              <TextField
                label="Ghi chú xem trước"
                multiline
                maxLength={1000}
                value={input}
                onChangeText={type}
              />
              <Button
                label="Thêm ghi chú"
                loading={add.isPending}
                disabled={!input.trim() || !!course.data?.archived}
                onPress={() => add.mutate({ content: input.trim(), seconds: time.current ?? 0 })}
              />
              {!!add.error && (
                <Text accessibilityRole="alert" className="text-danger">
                  {errorMessage(add.error)}
                </Text>
              )}
              {l.notes.map((row) => (
                <View key={row.id} className="gap-2 rounded-[12px] bg-white p-3">
                  <Text className="font-semibold text-primary">
                    {number(Math.floor(row.seconds / 60))}:{number(row.seconds % 60)}
                  </Text>
                  <Text className="font-sans text-ink-primary">{row.content}</Text>
                  <RemoveNote id={row.id} />
                </View>
              ))}
            </View>
          ) : (
            <>
              <Text className="text-[14px] leading-[18px] font-semibold text-ink-primary">
                Bài giảng trong học phần
              </Text>
              <Result query={outline}>
                {(data) =>
                  data.rows.map((row) => {
                    const active = row.id === l.id;
                    const seconds = active ? duration : row.durationSeconds;
                    const minutes = seconds ? Math.ceil(seconds / 60) + ' phút · ' : '';
                    return (
                      <Pressable
                        key={row.id}
                        accessibilityRole="button"
                        accessibilityLabel={'Xem trước ' + row.title}
                        onPress={() => {
                          if (active) {
                            scroll.current?.scrollTo({ y: 0 });
                            toggle.current?.();
                          } else
                            router.replace({
                              pathname: R.LECTURER_LESSONS.PREVIEW,
                              params: { id: row.id },
                            });
                        }}
                        className={
                          'min-h-[56px] rounded-[12px] flex-row items-center gap-3 ' +
                          (active ? 'bg-primary-soft' : '')
                        }
                      >
                        <Text className="min-w-[35px] font-sans text-[24px] text-ink-secondary">
                          {number(row.order)}
                        </Text>
                        <View className="flex-1 gap-1">
                          <Text className="text-[14px] font-sans leading-[18px] text-ink-primary">
                            {row.title}
                          </Text>
                          <View className="flex-row gap-1 items-center">
                            <Clock size={12} color="#afafaf" />
                            <Text
                              className={
                                'text-[11px] font-sans leading-4 ' +
                                (active ? 'text-ink-secondary' : 'text-primary')
                              }
                            >
                              {minutes}
                              {active
                                ? 'Bản xem trước'
                                : row.kind === 'pdf'
                                  ? 'PDF'
                                  : row.kind === 'video'
                                    ? 'Video'
                                    : 'Bài đọc'}
                            </Text>
                            {!active && <CheckCircle2 size={12} color="#2563eb" />}
                          </View>
                        </View>
                        <View className="h-11 w-11 rounded-full bg-primary items-center justify-center">
                          <Play size={22} color="white" />
                        </View>
                      </Pressable>
                    );
                  })
                }
              </Result>
              {skip > 0 && (
                <Button label="Trang trước" variant="ghost" onPress={() => page(skip - 50)} />
              )}
              {!!count && skip + 50 < count && (
                <Button label="Trang sau" variant="ghost" onPress={() => page(skip + 50)} />
              )}
            </>
          )}
        </View>
        <View className="px-5 pt-[76px]">
          <Button label="Hoàn thành & học tiếp →" style={{ borderRadius: 26 }} onPress={done} />
        </View>
      </ScrollView>
      <BottomSheet
        visible={materials}
        title="Tài liệu bài giảng"
        scrollable
        onClose={() => showMaterials(false)}
      >
        <View className="gap-3">
          <Text className="text-ink-primary">{l.content}</Text>
          <Attachments
            kind="lesson"
            id={l.id}
            title={l.title}
            editable={course.data?.archived === false}
          />
          <Button
            label="Hỏi đáp"
            variant="soft"
            onPress={() => {
              showMaterials(false);
              go(R.SHARED.QA_LIST, undefined, { lessonId: l.id });
            }}
          />
          <Button label="Đóng tài liệu" variant="ghost" onPress={() => showMaterials(false)} />
        </View>
      </BottomSheet>
    </>
  );
}

function RemoveNote({ id }: { id: string }) {
  const task = useWrite('/notes/' + id, undefined, 'delete');
  return <Action label="Xóa ghi chú" soft task={task} />;
}
