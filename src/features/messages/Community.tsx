import { io } from 'socket.io-client';
import { queryClient } from '@/services/api/query';
import { APP_CONFIG } from '@/constants/config';
import { Attachments, type Meta } from '@/components/ui/Attachments';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, TextField } from '@/components/ui';
import { Page, Heading, Hint, Result, Action, go } from '@/components/layout/Resource';
import { ROUTES as R } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useResource, useWrite } from '@/services/api/resources';
import { useClasses, useClass, useRoster } from '@/features/classes';

type Person = { id: string; fullName: string };
type Message = {
  id: string;
  seq: number;
  sender: Person;
  senderId: string;
  content: string;
  pinned: boolean;
  deleted: boolean;
};
type Chat = { id: string; title: string; group: boolean; unread: boolean; latest?: Message };
type History = {
  attachments: (Meta & { resourceId: string })[];
  messages: Message[];
  group: boolean;
  disabled: boolean;
  classId: string;
};
const useUser = () => useAuthStore((s) => s.user);
const open = (c: Chat) => go(c.group ? R.SHARED.CHAT_GROUP : R.SHARED.CHAT_DIRECT, c.id);
export function Inbox() {
  const rows = useResource<Chat[]>('/conversations', true, 15000);
  const classes = useClasses();
  const [id, set] = useState('');
  return (
    <Page title="Tin nhắn" tab>
      <Result query={rows} empty="Chưa có tin nhắn">
        {(list) =>
          list.map((c) => (
            <Card key={c.id} onPress={() => open(c)}>
              <Heading>
                {c.unread ? '● ' : ''}
                {c.title}
              </Heading>
              <Hint>{c.latest?.content}</Hint>
            </Card>
          ))
        }
      </Result>
      <Heading>Trò chuyện theo lớp</Heading>
      <Result query={classes}>
        {(list) =>
          list.map((c) => <Button variant="soft" label={c.name} key={c.id} onPress={() => set(c.id)} />)
        }
      </Result>
      {id && <NewChat key={id} id={id} />}
    </Page>
  );
}
function NewChat({ id }: { id: string }) {
  const user = useUser();
  const roster = useRoster(id);
  const cls = useClass(id);
  const task = useWrite<Chat>('/classes/' + id + '/conversations', open);
  return (
    <Card className="gap-2">
      <Action label="Chat nhóm lớp" task={task} />
      <Result query={roster}>
        {(rows) =>
          [...(cls.data ? [cls.data.lecturer] : []), ...rows.map((r) => r.student)]
            .filter((s) => s.id !== user?.id)
            .map((s) => (
              <Action key={s.id} soft label={s.fullName} body={{ peerId: s.id }} task={task} />
            ))
        }
      </Result>
    </Card>
  );
}
function MessageCard({ item, moderator, files }: { files: Meta[]; item: Message; moderator: boolean }) {
  const mine = useUser()?.id === item.senderId;
  const del = useWrite('/messages/' + item.id, undefined, 'delete');
  const pin = useWrite('/messages/' + item.id + '/pin');
  return (
    <Card className={mine ? 'ml-8 gap-2 bg-primary-soft' : 'mr-8 gap-2'}>
      <Hint>
        {item.pinned ? 'Đã ghim · ' : ''}
        {item.sender.fullName}
      </Hint>
      <Text selectable>{item.deleted ? 'Đã xóa' : item.content}</Text>
      {!item.deleted && (
        <>
          <Attachments files={files} kind="message" id={item.id} editable={mine} />
          {mine && <Action label="Xóa" task={del} soft />}
          {moderator && <Action label={item.pinned ? 'Bỏ ghim' : 'Ghim'} task={pin} soft />}
        </>
      )}
    </Card>
  );
}
export function ChatPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const teacher = user?.role === 'lecturer';
  const accessToken = useAuthStore((s) => s.accessToken);
  useEffect(() => {
    if (!accessToken || !id) return;
    const socket = io(APP_CONFIG.apiBaseUrl.replace(/\/v1\/?$/, ''), {
      auth: { token: accessToken },
      transports: ['websocket'],
    });
    const sync = () =>
      void queryClient.invalidateQueries({
        predicate: (q) => String(q.queryKey.at(-1)).startsWith('/conversations'),
      });
    socket.on('connect', () =>
      socket.emit('join', id, (ok: boolean) => {
        if (ok) sync();
      }),
    );
    socket.on('changed', sync);
    return () => {
      socket.close();
    };
  }, [id, accessToken]);
  const path = '/conversations/' + id;
  const [before, page] = useState<number>(),
    [content, set] = useState(''),
    [key, next] = useState(() => Date.now().toString());
  const history = useResource<History>(
    path + '/messages' + (before ? '?before=' + before : ''),
    !!id,
    5000,
  );
  const send = useWrite(path + '/messages', () => {
    set('');
    next(Date.now().toString());
    page(undefined);
  });
  const toggle = useWrite('/classes/' + history.data?.classId, undefined, 'patch');
  const { mutate: read } = useWrite(path + '/read');
  const seq = history.data?.messages.at(-1)?.seq;
  useEffect(() => {
    if (seq && !before) read({ seq });
  }, [seq, read, before]);
  return (
    <Page title="Trò chuyện">
      <Result query={history}>
        {(h) => (
          <>
            {h.group && teacher && (
              <Action
                label={h.disabled ? 'Bật chat' : 'Tắt chat'}
                task={toggle}
                body={{ chatDisabled: !h.disabled }}
                soft
              />
            )}
            {h.messages.length === 50 && (
              <Button label="Tin cũ hơn" onPress={() => page(h.messages[0].seq)} />
            )}
            {before && <Button label="Tin mới nhất" onPress={() => page(undefined)} />}
            {!h.messages.length && <Hint>Chưa có tin nhắn</Hint>}
            {h.messages.map((m) => (
              <MessageCard
                files={h.attachments.filter((f) => f.resourceId === m.id)}
                key={m.id}
                item={m}
                moderator={h.group && teacher}
              />
            ))}
            {h.disabled ? (
              <Hint>Giảng viên đã tắt chat nhóm.</Hint>
            ) : (
              <>
                <TextField
                  placeholder="Nhập tin nhắn"
                  value={content}
                  onChangeText={set}
                  editable={!send.isPending}
                />
                <Action
                  label="Gửi"
                  task={send}
                  body={{ clientMessageId: key, content }}
                  disabled={!content.trim()}
                />
              </>
            )}
          </>
        )}
      </Result>
    </Page>
  );
}
type Reply = {
  id: string;
  author: Person;
  content: string;
  accepted: boolean;
  _count: { votes: number };
  votes: unknown[];
};
type Question = { id: string; author: Person; content: string; answers: Reply[] };
function ReplyCard({ a }: { a: Reply }) {
  const vote = useWrite('/answers/' + a.id + '/vote'),
    accept = useWrite('/answers/' + a.id + '/accept');
  const user = useUser();
  return (
    <View className="gap-2 border-t border-border pt-3">
      <Hint>
        {a.author.fullName}
        {a.accepted ? ' · Đáp án đúng' : ''}
      </Hint>
      <Text>{a.content}</Text>
      <Action task={vote} label={'Hữu ích · ' + a._count.votes} disabled={!!a.votes.length} soft />
      {user?.role === 'lecturer' && !a.accepted && <Action label="Chọn đáp án" task={accept} />}
    </View>
  );
}
function Ask({ path, label }: { path: string; label: string }) {
  const [content, set] = useState('');
  const task = useWrite(path, () => set(''));
  return (
    <>
      <TextField placeholder={label} value={content} onChangeText={set} />
      <Action label={label} task={task} body={{ content }} disabled={!content.trim()} />
    </>
  );
}
export function Discussion() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const path = '/lessons/' + lessonId + '/questions';
  const rows = useResource<Question[]>(path);
  return (
    <Page title="Hỏi đáp bài học">
      <Ask label="Đặt câu hỏi" path={path} />
      <Result query={rows}>
        {(list) =>
          list.map((q) => (
            <Card className="gap-3" key={q.id}>
              <Hint>{q.author.fullName}</Hint>
              <Heading>{q.content}</Heading>
              {q.answers.map((a) => (
                <ReplyCard key={a.id} a={a} />
              ))}
              <Ask label="Trả lời" path={'/questions/' + q.id + '/answers'} />
            </Card>
          ))
        }
      </Result>
    </Page>
  );
}
type Notice = { id: string; title: string; read: boolean; path: string };
function NoticeCard({ n }: { n: Notice }) {
  const mark = useWrite('/notifications/' + n.id + '/read', () => router.push(n.path as Href));
  return (
    <Card onPress={() => mark.mutate({})}>
      <Heading>
        {n.read ? '' : '● '}
        {n.title}
      </Heading>
      {mark.isError && <Hint>Không thể mở, thử lại</Hint>}
    </Card>
  );
}
export function Notifications() {
  const [skip, page] = useState(0);
  const rows = useResource<Notice[]>('/notifications?skip=' + skip, true, 20000);
  const all = useWrite('/notifications/all/read');
  return (
    <Page title="Thông báo">
      <Action label="Đánh dấu đã đọc" task={all} soft />
      <Result query={rows}>{(list) => list.map((n) => <NoticeCard n={n} key={n.id} />)}</Result>
      {skip > 0 && <Button label="Trang trước" onPress={() => page(skip - 50)} />}
      {rows.data?.length === 50 && <Button label="Trang sau" onPress={() => page(skip + 50)} />}
    </Page>
  );
}
type EventItem = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  ownerId: string;
  classId?: string;
};
const local = (date: string) => new Date(Date.parse(date) + 7 * 3600000).toISOString().slice(0, 16);
export function CalendarView({ week = false }: { week?: boolean }) {
  const user = useUser();
  const classes = useClasses();
  const [weekly, set] = useState(week),
    [offset, move] = useState(0);
  const [today] = useState(() => new Date(Date.now() + 7 * 3600000));
  const y = today.getUTCFullYear(),
    m = today.getUTCMonth(),
    d = today.getUTCDate() - ((today.getUTCDay() + 6) % 7);
  const start = (n: number) =>
    new Date(Date.UTC(y, m + (weekly ? 0 : n), weekly ? d + 7 * n : 1, -7)).toISOString();
  const from = start(offset),
    to = start(offset + 1);
  const query = useResource<EventItem[]>('/events?from=' + from + '&to=' + to);
  const [title, t] = useState(''),
    [begin, b] = useState(''),
    [end, e] = useState(''),
    [classId, choose] = useState(''),
    [edit, select] = useState('');
  const reset = () => {
    select('');
    t('');
    b('');
    e('');
    choose('');
  };
  const save = useWrite(edit ? '/events/' + edit : '/events', reset, edit ? 'patch' : 'post');
  const remove = useWrite('/events/' + edit, reset, 'delete');
  return (
    <Page title="Lịch học">
      <Button
        label={weekly ? 'Xem tháng' : 'Xem tuần'}
        variant="soft"
        onPress={() => {
          set(!weekly);
          move(0);
        }}
      />
      <View className="flex-row items-center justify-between">
        <Button size="sm" label="Trước" onPress={() => move(offset - 1)} />
        <Heading>{local(from).slice(0, 10)}</Heading>
        <Button size="sm" label="Sau" onPress={() => move(offset + 1)} />
      </View>
      <Result query={query} empty="Không có sự kiện">
        {(rows) =>
          rows.map((ev) => (
            <Card
              key={ev.id}
              onPress={
                ev.ownerId === user?.id
                  ? () => {
                      select(ev.id);
                      t(ev.title);
                      b(local(ev.startsAt));
                      e(local(ev.endsAt));
                    }
                  : undefined
              }
            >
              <Heading>{ev.title}</Heading>
              <Hint>
                {local(ev.startsAt)} – {local(ev.endsAt)}
              </Hint>
            </Card>
          ))
        }
      </Result>
      <Heading>{edit ? 'Chỉnh sửa' : 'Tạo sự kiện'}</Heading>
      <TextField placeholder="Sự kiện" value={title} onChangeText={t} />
      <TextField
        label="Bắt đầu (giờ Việt Nam)"
        placeholder="YYYY-MM-DDTHH:mm"
        value={begin}
        onChangeText={b}
      />
      <TextField label="Kết thúc" placeholder="YYYY-MM-DDTHH:mm" value={end} onChangeText={e} />
      {!edit &&
        user?.role === 'lecturer' &&
        classes.data?.map((c) => (
          <Button
            key={c.id}
            label={c.name}
            variant={classId === c.id ? 'primary' : 'soft'}
            onPress={() => choose(classId === c.id ? '' : c.id)}
          />
        ))}
      <Action
        label="Lưu sự kiện"
        task={save}
        body={{
          title,
          startsAt: begin + ':00+07:00',
          endsAt: end + ':00+07:00',
          classId: (!edit && classId) || undefined,
        }}
      />
      {edit && (
        <>
          <Action label="Xóa sự kiện" task={remove} soft />
          <Button label="Hủy" onPress={reset} />
        </>
      )}
    </Page>
  );
}
