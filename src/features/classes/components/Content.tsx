import { saveReading } from '@/services/storage/lessons';
import { useMutation } from '@tanstack/react-query';
import { Platform , Text, Switch } from 'react-native';
import { Attachments } from '@/components/ui/Attachments';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Badge, Button, Card, TextField } from '@/components/ui';
import { Page, Heading, Hint, Result, Action, go } from '@/components/layout/Resource';
import { ROUTES as R } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useResource, useWrite } from '@/services/api/resources';
import { useClasses } from '../services';

type Post = {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  publishAt: string;
  comments: { id: string; content: string; author: { fullName: string } }[];
};
type Lesson = {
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
const iso = (s: string) => {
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
export function PostForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [title, t] = useState(''),
    [content, c] = useState(''),
    [at, set] = useState(''),
    [pinned, pin] = useState(false);
  const [reminder, remind] = useState('');
  const task = useWrite('/classes/' + id + '/announcements', () => router.back());
  return (
    <Page title="Đăng thông báo">
      <TextField label="Tiêu đề" placeholder="Tiêu đề" value={title} onChangeText={t} />
      <TextField label="Nội dung" placeholder="Nội dung" multiline value={content} onChangeText={c} />
      <TextField label="Lưu ý khi vào lớp" value={reminder} onChangeText={remind} multiline />
      <Hint>Ghim lên đầu bảng tin</Hint>
      <Switch value={pinned} onValueChange={pin} />
      <Schedule value={at} change={set} />
      <Action
        label="Đăng"
        task={task}
        body={{ title, content, reminder: reminder.trim() || undefined, pinned, publishAt: iso(at) }}
        disabled={!!at && !iso(at)}
      />
    </Page>
  );
}
function Comments({ id }: { id: string }) {
  const [content, set] = useState('');
  const post = useResource<Post>('/announcements/' + id);
  const task = useWrite('/announcements/' + id + '/comments', () => set(''));
  return (
    <Result query={post}>
      {(p) => (
        <>
          <Heading>{p.title}</Heading>
          <Text>{p.content}</Text>
          <Attachments kind="announcement" id={id} editable />
          <Heading>Bình luận</Heading>
          {p.comments.map((m) => (
            <Card key={m.id}>
              <Heading>{m.author.fullName}</Heading>
              <Text>{m.content}</Text>
            </Card>
          ))}
          <TextField placeholder="Viết bình luận" value={content} onChangeText={set} />
          <Action label="Gửi bình luận" task={task} body={{ content }} />
        </>
      )}
    </Result>
  );
}
export function Library() {
  const { id, classId } = useLocalSearchParams<{ id?: string; classId?: string }>();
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
function LessonForm({ classId, lesson }: { classId: string; lesson?: Lesson }) {
  const [title, t] = useState(lesson?.title ?? ''),
    [chapter, ch] = useState(lesson?.chapter.title ?? ''),
    [content, c] = useState(lesson?.content ?? ''),
    [at, set] = useState(''),
    [order, o] = useState(String(lesson?.order ?? 1));
  const task = useWrite(
    lesson ? '/lessons/' + lesson.id : '/classes/' + classId + '/lessons',
    () => router.back(),
    lesson ? 'patch' : 'post',
  );
  const data = {
    title,
    content,
    chapter: lesson ? undefined : chapter,
    kind: lesson?.kind ?? 'reading',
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
      <TextField label="Thứ tự" value={order} keyboardType="number-pad" onChangeText={o} />
      <TextField label="Tên bài học" placeholder="Tên bài học" value={title} onChangeText={t} />
      <TextField label="Nội dung" placeholder="Nội dung" multiline value={content} onChangeText={c} />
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
  const { classId, id } = useLocalSearchParams<{ classId: string; id?: string }>();
  const query = useResource<Lesson>('/lessons/' + id, !!id);
  return (
    <Page title="Soạn bài giảng">
      {id ? (
        <Result query={query}>{(l) => <LessonForm classId={l.chapter.classId} lesson={l} />}</Result>
      ) : (
        <LessonForm classId={classId} />
      )}
    </Page>
  );
}
export function Reading({ format = 'default' }: { format?: 'default' | 'reading' | 'pdf' }) {
  const { id, fileId } = useLocalSearchParams<{ id: string; fileId?: string }>();
  const teacher = useTeacher();
  const path = '/lessons/' + id;
  const query = useResource<Lesson>(path, !!id);
  const finish = useWrite(path + '/progress');
  const uid = useAuthStore((s) => s.user?.id);
  const cache = useMutation({
    mutationFn: async (lesson: Lesson) => {
      if (uid && useAuthStore.getState().user?.id === uid) saveReading(uid, lesson);
      else throw Error();
    },
  });
  const complete = query.data?.progress[0]?.completed;
  const reading = format === 'reading';
  const pdf = format === 'pdf';
  return (
    <Page
      title={teacher ? 'Xem trước' : reading ? 'Bài học dạng đọc' : pdf ? 'Tài liệu bài học' : 'Bài học'}
      right={reading && query.data ? <Badge label={complete ? 'Đã học' : 'Đang đọc'} tone={complete ? 'success' : 'primary'} /> : undefined}
    >
      <Result query={query}>
        {(l) => (
          <>
            {reading || pdf ? (
              <>
                <Text className="text-[12px] font-semibold text-primary">{l.chapter.title}</Text>
                <Text className="text-[22px] font-bold leading-[30px] text-ink-primary">{l.title}</Text>
                {reading && <Card className="gap-3.5">
                  <Text className="text-[14px] leading-[23px] text-ink-secondary">{l.content}</Text>
                </Card>}
              </>
            ) : (
              <>
                <Hint>{l.chapter.title} · Bài {l.order}</Hint>
                <Heading>{l.title}</Heading>
                <Text className="text-[16px] leading-7 text-ink-primary">{l.content}</Text>
              </>
            )}
            {!teacher && Platform.OS !== 'web' && (
              <>
                <Button
                  variant="soft"
                  label={cache.isSuccess ? 'Đã lưu bài đọc' : 'Lưu bài đọc ngoại tuyến'}
                  loading={cache.isPending}
                  onPress={() => cache.mutate(l)}
                />
                {cache.isError && <Hint>Không thể lưu. Kiểm tra dung lượng và thử lại.</Hint>}
              </>
            )}
            <Attachments
              kind="lesson"
              id={l.id}
              title={l.title}
              seconds={l.progress[0]?.seconds}
              editable={teacher}
              selectedFile={fileId}
              mediaType={pdf ? 'application/pdf' : undefined}
            />
            {!teacher && l.kind === 'video' && (
              <Button label="Toàn màn hình" variant="soft" onPress={() => go(R.STUDENT_LESSONS.VIDEO_LANDSCAPE, id)} />
            )}
            <Button
              label="Hỏi đáp"
              variant="soft"
              onPress={() => go(R.SHARED.QA_LIST, undefined, { lessonId: id })}
            />
            {teacher ? (
              <Button label="Chỉnh sửa" onPress={() => go(R.LECTURER_LESSONS.CREATE, id)} />
            ) : (
              <>
                <Action
                  label={l.progress[0]?.completed ? 'Đã học' : 'Đánh dấu đã học'}
                  task={finish}
                  body={{ completed: true }}
                  disabled={l.progress[0]?.completed}
                />
                <Button
                  variant="soft"
                  label="Ghi chú cá nhân"
                  onPress={() => go(R.STUDENT_LESSONS.NOTES, id)}
                />
              </>
            )}
          </>
        )}
      </Result>
    </Page>
  );
}
