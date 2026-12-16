import { Image } from 'expo-image';
import { ChevronRight } from 'lucide-react-native';
import { useLessonMedia } from '@/features/lessons/useLessonMedia';
import { ScreenContainer } from '@/components/layout';
import { ClassHeader } from './StudentBoard';
import { PdfDocument } from '@/features/lessons/components/PdfDocument';
import { PortraitPlayer } from '@/features/lessons/components/PortraitPlayer';
import { LessonCompleteModal } from '@/features/lessons/components/LessonCompleteModal';
import { saveReading } from '@/services/storage/lessons';
import { useMutation } from '@tanstack/react-query';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Attachments, type Meta } from '@/components/ui/Attachments';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, TextField } from '@/components/ui';
import { Page, Heading, Hint, Result, Action, go } from '@/components/layout/Resource';
import { ROUTES as R } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useResource, useWrite } from '@/services/api/resources';
import { useClass, useClasses } from '../services';

type Post = {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  commentsDisabled: boolean;
  publishAt: string;
  comments: { id: string; content: string; author: { fullName: string } }[];
};
type Neighbor = { id: string; kind: string; title: string; order: number };
export type Lesson = {
  assignment?: { id: string; title: string; kind: 'essay' | 'quiz'; count?: number } | null;
  previous: Neighbor | null;
  next: Neighbor | null;
  updatedAt: string;
  id: string;
  title: string;
  content: string;
  publishAt: string | null;
  kind: string;
  order: number;
  chapter: { title: string; classId: string };
  progress: { completed: boolean; seconds: number }[];
  notes: { id: string; content: string; seconds: number }[];
};
const when = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
export const iso = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return;
  const date = Date.parse(s + ':00+07:00');
  if (Number.isFinite(date) && new Date(date + 7 * 3600000).toISOString().slice(0, 16) === s)
    return new Date(date).toISOString();
};
const useTeacher = () => useAuthStore((s) => s.user?.role === 'lecturer');
function Schedule({ value, change }: { value: string; change: (s: string) => void }) {
  return (
    <TextField
      label="Hẹn giờ (giờ Việt Nam)"
      placeholder="YYYY-MM-DDTHH:mm"
      value={value}
      onChangeText={change}
      errorText={value && !iso(value) ? 'Ngày hoặc giờ không hợp lệ' : undefined}
    />
  );
}
export function Board({ id, compact = false }: { id: string; compact?: boolean }) {
  const teacher = useTeacher();
  const posts = useResource<Post[]>('/classes/' + id + '/announcements', !!id, 30000);
  const [selected, setSelected] = useState('');
  return (
    <>
      <Heading>Bảng tin</Heading>
      {teacher && !compact && (
        <Button label="Đăng thông báo" onPress={() => go(R.LECTURER_CLASS.POST_ANNOUNCEMENT, id)} />
      )}
      <Result query={posts} empty="Lớp chưa có thông báo">
        {(rows) =>
          rows.slice(0, compact ? 1 : rows.length).map((p) => (
            <Card
              key={p.id}
              className="gap-2"
              onPress={() => (teacher ? setSelected(p.id) : go(R.STUDENT_CLASS.ANNOUNCEMENT, p.id))}
            >
              <Text className="font-bold text-primary">
                {p.pinned ? 'Đã ghim · ' : ''}
                {p.title}
              </Text>
              <Hint>{when(p.publishAt)}</Hint>
              <Text numberOfLines={3}>{p.content}</Text>
            </Card>
          ))
        }
      </Result>
      {selected && <Comments key={selected} id={selected} />}
    </>
  );
}
export function Comments({ id, archived = false }: { id: string; archived?: boolean }) {
  const [content, set] = useState('');
  const post = useResource<Post>('/announcements/' + id);
  const task = useWrite('/announcements/' + id + '/comments', () => set(''));
  return (
    <Result query={post}>
      {(p) => (
        <>
          <Heading>{p.title}</Heading>
          <Text>{p.content}</Text>
          <Attachments kind="announcement" id={id} editable={!archived} />
          <Heading>Bình luận</Heading>
          {p.comments.map((m) => (
            <Card key={m.id}>
              <Heading>{m.author.fullName}</Heading>
              <Text>{m.content}</Text>
            </Card>
          ))}
          {p.commentsDisabled ? (
            <Hint>Đã tắt bình luận</Hint>
          ) : (
            !archived && (
              <>
                <TextField placeholder="Viết bình luận" value={content} onChangeText={set} />
                <Action
                  label="Gửi bình luận"
                  task={task}
                  body={{ content }}
                  disabled={!content.trim()}
                />
              </>
            )
          )}
        </>
      )}
    </Result>
  );
}
export function Library() {
  const { id, classId } = useLocalSearchParams<{
    id?: string;
    classId?: string;
  }>();
  const teacher = useTeacher();
  const classes = useClasses();
  const cid = classId || id || '';
  const lessons = useResource<Lesson[]>('/classes/' + cid + '/lessons', !!cid, 30000);
  return (
    <Page title={teacher ? 'Quản lý bài giảng' : 'Bài học'}>
      {!cid ? (
        <Result query={classes}>
          {(rows) =>
            rows.map((c) => (
              <Button
                key={c.id}
                label={c.name}
                onPress={() =>
                  go(teacher ? R.LECTURER_LESSONS.MANAGE : R.STUDENT_LESSONS.LIST, undefined, {
                    classId: c.id,
                  })
                }
              />
            ))
          }
        </Result>
      ) : (
        <>
          {teacher && (
            <Button
              label="Tạo bài giảng"
              onPress={() => go(R.LECTURER_LESSONS.CREATE, undefined, { classId: cid })}
            />
          )}
          <Result query={lessons} empty="Chưa có bài học">
            {(rows) => (
              <>
                {!teacher && (
                  <Hint>
                    Đã học {rows.filter((l) => l.progress[0]?.completed).length}/{rows.length} bài
                  </Hint>
                )}
                {rows.map((l) => (
                  <Card
                    key={l.id}
                    className="gap-2"
                    onPress={() =>
                      go(teacher ? R.LECTURER_LESSONS.PREVIEW : R.STUDENT_LESSONS.READING, l.id)
                    }
                  >
                    <Hint>
                      {l.chapter.title} · Bài {l.order}
                    </Hint>
                    <Heading>{l.title}</Heading>
                    <Hint>
                      {l.progress[0]?.completed
                        ? 'Đã học'
                        : l.publishAt
                          ? when(l.publishAt)
                          : 'Bản nháp'}
                    </Hint>
                  </Card>
                ))}
              </>
            )}
          </Result>
        </>
      )}
    </Page>
  );
}
export function LessonAssignment({
  classId,
  value,
  change,
}: {
  classId: string;
  value: Lesson['assignment'];
  change: (next: Lesson['assignment']) => void;
}) {
  const [open, setOpen] = useState(false);
  const [skip, setSkip] = useState(0);
  const choices = useResource<NonNullable<Lesson['assignment']>[]>(
    '/classes/' + classId + '/assignments?skip=' + skip,
    !!classId && open,
  );
  return (
    <View className="gap-2 rounded-[12px] bg-white px-3 py-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chọn bài tập đi kèm"
        className="flex-row items-center gap-3 min-h-[47px]"
        onPress={() => setOpen(!open)}
      >
        <Image
          source={require('@/assets/figma/class-paperclip.svg')}
          style={{ width: 20, height: 20 }}
        />
        <View className="flex-1 gap-1">
          <Text className="text-[14px] leading-[18px] font-semibold text-ink-primary">
            {value?.title ?? 'Gắn bài tập đi kèm'}
          </Text>
          {!!value && (
            <Text className="font-sans text-[12px] text-ink-secondary">
              {value.kind === 'essay' ? 'Tự luận' : value.count ? value.count + ' câu' : 'Kiểm tra'}{' '}
              · Đã gắn bài tập
            </Text>
          )}
        </View>
        <ChevronRight
          color="#afafaf"
          size={20}
          style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}
        />
      </Pressable>
      {open && (
        <>
          <Result query={choices} empty="Chưa có bài tập trong lớp.">
            {(rows) =>
              rows.map((row) => (
                <Button
                  key={row.id}
                  label={row.title}
                  variant="ghost"
                  onPress={() => {
                    change(row);
                    setOpen(false);
                  }}
                />
              ))
            }
          </Result>
          {skip > 0 && (
            <Button label="Trang trước" variant="soft" onPress={() => setSkip(skip - 50)} />
          )}
          {choices.data?.length === 50 && (
            <Button label="Trang sau" variant="soft" onPress={() => setSkip(skip + 50)} />
          )}
          {value && (
            <Button
              label="Gỡ bài tập"
              variant="outline"
              onPress={() => {
                change(null);
                setOpen(false);
              }}
            />
          )}
        </>
      )}
    </View>
  );
}

function LessonForm({ classId, lesson }: { classId: string; lesson?: Lesson }) {
  const [title, t] = useState(lesson?.title ?? ''),
    [chapter, ch] = useState(lesson?.chapter.title ?? ''),
    [content, c] = useState(lesson?.content ?? ''),
    [at, set] = useState(''),
    [order, o] = useState(String(lesson?.order ?? 1));
  const [kind, setKind] = useState(lesson?.kind ?? 'reading');
  const [assignment, setAssignment] = useState(lesson?.assignment);
  const task = useWrite(
    lesson ? '/lessons/' + lesson.id : '/classes/' + classId + '/lessons',
    () => router.back(),
    lesson ? 'patch' : 'post',
  );
  const data = {
    title,
    content,
    chapter: lesson ? undefined : chapter,
    assignmentId: assignment?.id ?? null,
    kind,
    order: Number(order),
  };
  return (
    <>
      <TextField
        label="Chương"
        placeholder="Chương"
        editable={!lesson}
        value={chapter}
        onChangeText={ch}
      />
      <Hint>Loại bài học</Hint>
      <View className="flex-row gap-2">
        {Object.entries({ reading: 'Bài đọc', video: 'Video', pdf: 'PDF' }).map(
          ([value, label]) => (
            <View key={value} className="flex-1">
              <Button
                size="sm"
                label={label}
                variant={kind === value ? 'primary' : 'outline'}
                onPress={() => setKind(value)}
              />
            </View>
          ),
        )}
      </View>
      <TextField label="Thứ tự" value={order} keyboardType="number-pad" onChangeText={o} />
      <TextField label="Tên bài học" placeholder="Tên bài học" value={title} onChangeText={t} />
      <TextField
        label="Nội dung"
        placeholder="Nội dung"
        multiline
        value={content}
        onChangeText={c}
      />
      <LessonAssignment classId={classId} value={assignment} change={setAssignment} />
      <Schedule value={at} change={set} />
      <Action
        label={at ? 'Hẹn giờ' : 'Đăng bài'}
        task={task}
        disabled={!!at && !iso(at)}
        body={{ ...data, publishAt: iso(at) ?? new Date().toISOString() }}
      />
      <Action soft label="Lưu nháp" task={task} body={{ ...data, publishAt: null }} />
    </>
  );
}
export function LessonEditor() {
  const { classId, id } = useLocalSearchParams<{
    classId: string;
    id?: string;
  }>();
  const query = useResource<Lesson>('/lessons/' + id, !!id);
  return (
    <Page title="Soạn bài giảng">
      {id ? (
        <Result query={query}>
          {(l) => <LessonForm classId={l.chapter.classId} lesson={l} />}
        </Result>
      ) : (
        <LessonForm classId={classId} />
      )}
    </Page>
  );
}
function openLesson(lesson: Neighbor) {
  const path =
    lesson.kind === 'pdf'
      ? R.STUDENT_LESSONS.PDF
      : lesson.kind === 'video'
        ? R.STUDENT_LESSONS.VIDEO
        : R.STUDENT_LESSONS.READING;
  go(path, lesson.id, {}, true);
}

export function Reading({ format = 'default' }: { format?: 'default' | 'reading' | 'pdf' }) {
  const { id, fileId, at } = useLocalSearchParams<{
    id: string;
    fileId?: string;
    at?: string;
  }>();
  const teacher = useTeacher();
  const query = useResource<Lesson>('/lessons/' + id, !!id);
  if (teacher)
    return (
      <Page title="Xem trước">
        <Result query={query}>
          {(l) => (
            <>
              <Hint>
                {l.chapter.title} · Bài {l.order}
              </Hint>
              <Heading>{l.title}</Heading>
              <Text className="text-[16px] leading-7 text-ink-primary">{l.content}</Text>
              <Attachments kind="lesson" id={l.id} title={l.title} editable />
              <Button
                label="Hỏi đáp"
                variant="soft"
                onPress={() => go(R.SHARED.QA_LIST, undefined, { lessonId: id })}
              />
              <Button label="Chỉnh sửa" onPress={() => go(R.LECTURER_LESSONS.CREATE, id)} />
            </>
          )}
        </Result>
      </Page>
    );
  return (
    <ScreenContainer bottomSafeArea>
      <Result query={query}>
        {(l) => (
          <StudentLesson
            key={l.id + (at ?? '')}
            offset={at && /^\d{1,5}$/.test(at) ? Number(at) : undefined}
            lesson={l}
            format={format === 'default' ? 'video' : format}
            fileId={fileId}
          />
        )}
      </Result>
    </ScreenContainer>
  );
}

function StudentLesson({
  lesson: l,
  offset,
  format,
  fileId,
}: {
  lesson: Lesson;
  offset?: number;
  format: string;
  fileId?: string;
}) {
  const course = useClass(l.chapter.classId);
  const uid = useAuthStore((s) => s.user?.id);
  const [size, changeSize] = useState(16);
  const studentName = useAuthStore((s) => s.user?.fullName.trim().split(/\s+/).slice(-2).join(' '));
  const [finished, showFinished] = useState(false);
  const outline = useResource<{ completed: number; total: number }>(
    '/classes/' + l.chapter.classId + '/lessons?outline=true&take=1',
    finished,
  );
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Opening a reading or PDF counts once even before the student marks it complete.
  const { mutate: recordView, isError: viewFailed } = useWrite('/lessons/' + l.id + '/progress');
  useEffect(() => {
    if (course.data?.archived === false && !l.progress.length) recordView({});
  }, [course.data?.archived, l.progress.length, recordView]);
  const finish = useWrite('/lessons/' + l.id + '/progress', () => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    showFinished(true);
  });
  const cache = useMutation({
    mutationFn: async () => {
      if (!uid || useAuthStore.getState().user?.id !== uid) throw Error();
      saveReading(uid, l);
    },
  });
  const reading = format === 'reading';
  const [failedPdf, setFailedPdf] = useState(false);
  const pdf = format === 'pdf';
  const video = !reading && !pdf;
  const complete = l.progress[0]?.completed || finish.isSuccess;
  const title = String(l.order).padStart(2, '0') + '. ' + l.title;
  const files = useResource<Meta[]>('/files/lesson/' + l.id + '/list', pdf || reading);
  const illustration = useLessonMedia(
    reading ? files.data?.find((item) => item.mime.startsWith('image/'))?.id : undefined,
  );
  const [duration, setDuration] = useState(0);
  const position = useRef<number | undefined>(undefined);
  const notes = () =>
    go(
      R.STUDENT_LESSONS.NOTES,
      l.id,
      video && position.current !== undefined ? { at: String(position.current) } : {},
    );
  const qa = () => go(R.SHARED.QA_LIST, undefined, { lessonId: l.id });
  const materials = () => go(R.STUDENT_CLASS.MATERIALS, l.chapter.classId);
  const list = () => go(R.STUDENT_LESSONS.LIST, undefined, { classId: l.chapter.classId }, true);
  const next = l.next;
  const previous = l.previous;
  const paragraphs = l.content.split(/\n\s*\n/);
  return (
    <>
      <ClassHeader
        title={
          reading
            ? 'Bài học đang đọc'
            : pdf
              ? 'Trình xem tài liệu'
              : (course.data?.name ?? 'Bài học')
        }
        options={failedPdf ? undefined : materials}
      />
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          gap: 20,
          paddingBottom: 44,
        }}
      >
        {viewFailed && !complete && (
          <Button
            label="Chưa lưu lượt xem · Thử lại"
            variant="ghost"
            onPress={() => recordView({})}
          />
        )}
        {video && (
          <PortraitPlayer
            id={l.id}
            position={position}
            onDuration={setDuration}
            resume={offset ?? l.progress[0]?.seconds ?? 0}
          />
        )}
        {!pdf && !finished && (
          <Text className="text-[12px] uppercase leading-[17px] text-primary">
            {l.chapter.title}
            {reading && ' · Bài đọc'}
          </Text>
        )}
        {pdf ? (
          <Result query={files}>
            {(items) => {
              const file = items.find(
                (item) => item.mime === 'application/pdf' && (!fileId || item.id === fileId),
              );
              return file ? (
                <PdfDocument
                  key={file.id}
                  lesson={'Bài ' + String(l.order).padStart(2, '0') + ' · ' + l.title}
                  course={course.data?.name}
                  onFailure={setFailedPdf}
                  onBack={() => (router.canGoBack() ? router.back() : list())}
                  title={l.title}
                  file={file}
                  author={course.data?.lecturer.fullName}
                />
              ) : (
                <Hint>Chưa có tài liệu phù hợp.</Hint>
              );
            }}
          </Result>
        ) : (
          <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">{title}</Text>
        )}
        {course.error ? (
          <Result query={course}>{() => null}</Result>
        ) : (
          !pdf && (
            <Text className="text-[14px] leading-5 text-ink-secondary">
              {reading
                ? course.data?.name
                : course.data &&
                  'GV ' +
                    course.data.lecturer.fullName +
                    ' · Video' +
                    (duration ? ' ' + Math.ceil(duration / 60) + ' phút' : '')}
            </Text>
          )
        )}
        {reading && (
          <View className="min-h-[46px] flex-row items-center justify-between rounded-xl bg-surface px-3">
            <Hint>Cỡ chữ</Hint>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Giảm cỡ chữ"
              disabled={size <= 12}
              onPress={() => changeSize(size - 2)}
            >
              <Text className="text-[14px] text-primary">A−</Text>
            </Pressable>
            <Text className="text-[14px] font-semibold text-ink-primary">{size}</Text>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Tăng cỡ chữ"
              disabled={size >= 28}
              onPress={() => changeSize(size + 2)}
            >
              <Text className="text-[18px] text-primary">A+</Text>
            </Pressable>
          </View>
        )}
        {!failedPdf && (
          <>
            {complete && !finished && (
              <Badge label="✓ Đã học · Tiến độ đã được lưu" tone="success" />
            )}
            {video && (
              <>
                {!finished && (
                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <Button
                        label="← Bài trước"
                        variant="outline"
                        disabled={!previous}
                        onPress={() => previous && openLesson(previous)}
                      />
                    </View>
                    <View className="flex-1">
                      <Button
                        label="Bài sau →"
                        variant="outline"
                        disabled={!next}
                        onPress={() => next && openLesson(next)}
                      />
                    </View>
                  </View>
                )}
                <View className="flex-row">
                  {['Mô tả', 'Ghi chú', 'Hỏi đáp', 'Tài liệu'].map((label, i) => (
                    <Pressable
                      key={label}
                      accessibilityRole="button"
                      onPress={[undefined, notes, qa, materials][i]}
                      className={
                        i
                          ? 'h-[39px] flex-1 items-center justify-center border-b border-border'
                          : 'h-[39px] flex-1 items-center justify-center border-b-[3px] border-primary'
                      }
                    >
                      <Text
                        className={
                          i
                            ? 'text-[12px] text-ink-secondary'
                            : 'text-[12px] font-semibold text-primary'
                        }
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {finished ? (
                  <>
                    <View className="min-h-[104px] gap-3 rounded-[20px] bg-surface p-4">
                      <Text
                        numberOfLines={1}
                        className="text-[14px] font-semibold leading-5 text-ink-primary"
                      >
                        {paragraphs[0]}
                      </Text>
                      {paragraphs[1] && (
                        <Text
                          numberOfLines={2}
                          className="font-sans text-[14px] leading-5 text-ink-primary"
                        >
                          {paragraphs[1]}
                        </Text>
                      )}
                    </View>
                    {next && (
                      <View className="min-h-[84px] gap-3 rounded-[20px] bg-primary-soft p-4">
                        <Text className="text-[14px] font-semibold leading-5 text-ink-primary">
                          Tiếp theo · Bài {String(next.order).padStart(2, '0')}
                        </Text>
                        <Text className="font-sans text-[14px] leading-5 text-ink-primary">
                          {next.title} ·{' '}
                          {next.kind === 'reading'
                            ? 'Bài đọc'
                            : next.kind === 'pdf'
                              ? 'PDF'
                              : 'Video'}
                        </Text>
                      </View>
                    )}
                    <Button label="✓ Đã đánh dấu đã học" variant="outline" disabled />
                  </>
                ) : (
                  <View className="gap-3 rounded-[20px] bg-surface p-4">
                    {paragraphs.map((part, i) => (
                      <Text
                        key={i}
                        className={
                          paragraphs.length > 1 && i === 0
                            ? 'text-[18px] font-semibold leading-[22px] text-ink-primary'
                            : 'text-[14px] leading-5 text-ink-primary'
                        }
                      >
                        {part}
                      </Text>
                    ))}
                  </View>
                )}
              </>
            )}
            {reading &&
              paragraphs.map((part, i) => {
                const caption = i === 2 && illustration.media && part.length < 90;
                const callout = part.startsWith('> ');
                const heading = !caption && !callout && part.length < 65 && paragraphs.length > 1;
                return (
                  <View
                    key={i}
                    className={callout ? 'gap-3 rounded-[20px] bg-primary-soft p-4' : 'gap-5'}
                  >
                    <Text
                      style={{
                        fontSize: caption ? Math.max(12, size - 4) : heading ? size + 2 : size,
                        lineHeight: caption ? size + 1 : Math.round(size * 1.45),
                      }}
                      className={
                        caption
                          ? 'text-ink-secondary'
                          : heading || callout
                            ? 'font-semibold text-ink-primary'
                            : 'text-ink-primary'
                      }
                    >
                      {callout ? part.slice(2) : part}
                    </Text>
                    {i === Math.min(1, paragraphs.length - 1) &&
                      (illustration.media ? (
                        <Image
                          accessibilityLabel="Hình minh họa bài đọc"
                          source={{
                            uri: illustration.media.uri,
                            headers:
                              Platform.OS === 'web'
                                ? undefined
                                : {
                                    Authorization: 'Bearer ' + illustration.media.token,
                                  },
                          }}
                          style={{
                            width: '100%',
                            height: 164,
                            borderRadius: 20,
                          }}
                          cachePolicy="none"
                          contentFit="cover"
                        />
                      ) : illustration.error ? (
                        <Button
                          variant="ghost"
                          label="Tải lại hình minh họa"
                          onPress={illustration.retry}
                        />
                      ) : null)}
                  </View>
                );
              })}
            {!finished && (!pdf || Platform.OS !== 'web' || (files.data?.length ?? 0) > 1) && (
              <Attachments
                kind="lesson"
                id={l.id}
                title={l.title}
                seconds={l.progress[0]?.seconds}
                editable={false}
                selectedFile={fileId}
                mediaType={pdf ? 'application/pdf' : undefined}
              />
            )}
            {reading && Platform.OS !== 'web' && (
              <>
                <Button
                  variant="soft"
                  label={cache.isSuccess ? 'Đã lưu bài đọc' : 'Lưu bài đọc ngoại tuyến'}
                  loading={cache.isPending}
                  onPress={() => cache.mutate()}
                />
                {cache.isError && <Hint>Không thể lưu. Kiểm tra dung lượng và thử lại.</Hint>}
              </>
            )}
            {!video && <Button label="Hỏi đáp" variant="soft" onPress={qa} />}
            <Action
              label={complete ? 'Đã học' : 'Đánh dấu đã học'}
              task={finish}
              body={{ completed: true }}
              disabled={complete}
            />
            {!video && <Button variant="soft" label="Ghi chú cá nhân" onPress={notes} />}
          </>
        )}
      </ScrollView>
      <LessonCompleteModal
        visible={finished}
        lessonTitle={'Bài ' + String(l.order).padStart(2, '0') + ' · ' + l.title}
        studentName={studentName}
        progress={outline.data}
        onAssignment={
          l.assignment
            ? () => {
                const task = l.assignment;
                if (!task) return;
                showFinished(false);
                go(
                  task.kind === 'essay'
                    ? R.STUDENT_ASSIGNMENTS.ESSAY_DETAIL
                    : R.STUDENT_ASSIGNMENTS.QUIZ_INTRO,
                  task.id,
                );
              }
            : undefined
        }
        onDismiss={() => showFinished(false)}
        onNextLesson={next ? () => openLesson(next) : undefined}
        onBackToList={list}
      />
    </>
  );
}
