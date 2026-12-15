import { Attachments, type Meta } from '@/components/ui/Attachments';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View, Switch } from 'react-native';
import { Button, Card, TextField } from '@/components/ui';
import { Page, Heading, Hint, Result, Action, go } from '@/components/layout/Resource';
import { ROUTES as R } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useResource, useWrite } from '@/services/api/resources';
import { useClasses, useRoster } from '@/features/classes';

type Question = {
  type: string;
  prompt: string;
  options: string[];
  key?: string[];
  explanation?: string;
  hint?: string;
};
type Person = { fullName: string };
export type Attempt = {
  title: string;
  startedAt: string;
  attemptsAllowed: number;
  duration: number;
  id: string;
  student: Person;
  number: number;
  questions: Question[];
  answers: string[][];
  serverTime: string;
  expiresAt: string;
  finishedAt: string | null;
  score: number | null;
};
type Submission = {
  files: Meta[];
  id: string;
  content: string;
  link?: string;
  late: boolean;
  student: Person;
  grades: { score: number; feedback: string; state: string }[];
};
export type Work = {
  class: { name: string; lecturer: Person };
  serverTime: string;
  analysis?: { prompt: string; finished: number; correct: number }[];
  id: string;
  kind: string;
  classId: string;
  className: string;
  title: string;
  instructions: string;
  dueAt: string;
  opensAt: string;
  published: boolean;
  released: boolean;
  resubmit: boolean;
  submittedCount: number;
  submissions: Submission[];
  attempts: Attempt[];
  duration: number;
  attemptsAllowed: number;
  count: number;
};
const useTeacher = () => useAuthStore((s) => s.user?.role === 'lecturer');
const when = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
const destination = (teacher: boolean, w: Work) =>
  teacher
    ? R.LECTURER_ASSIGNMENTS.TRACKING
    : w.kind === 'essay'
      ? R.STUDENT_ASSIGNMENTS.ESSAY_DETAIL
      : R.STUDENT_ASSIGNMENTS.QUIZ_INTRO;

export function WorkList({ tab = false }: { tab?: boolean }) {
  const { classId } = useLocalSearchParams<{ classId?: string }>();
  const teacher = useTeacher();
  const [skip, set] = useState(0);
  const query = useResource<Work[]>(
    (classId ? '/classes/' + classId : '') + '/assignments?skip=' + skip,
    true,
    20000,
  );
  return (
    <Page
      title={teacher ? 'Giao và chấm bài' : 'Bài tập'}
      tab={tab}
      right={
        <Button
          fullWidth={false}
          size="sm"
          variant="soft"
          label="Làm mới"
          onPress={() => void query.refetch()}
        />
      }
    >
      {teacher && (
        <>
          <Button
            label="Tạo bài tự luận"
            onPress={() =>
              go(R.LECTURER_ASSIGNMENTS.CREATE_ESSAY, undefined, { classId: classId ?? '' })
            }
          />
          <Button
            variant="soft"
            label="Tạo bài kiểm tra"
            onPress={() => go(R.LECTURER_ASSIGNMENTS.QUIZ_SETUP, undefined, { classId: classId ?? '' })}
          />
        </>
      )}
      <Result query={query} empty="Chưa có bài tập">
        {(rows) =>
          rows.map((w) => (
            <Card className="gap-2" key={w.id} onPress={() => go(destination(teacher, w), w.id)}>
              <Hint>
                {w.className} · {w.kind === 'quiz' ? 'Trắc nghiệm' : 'Tự luận'}
              </Hint>
              <Heading>{w.title}</Heading>
              <Hint>{w.published ? 'Hạn nộp ' + when(w.dueAt) : 'Bản nháp'}</Hint>
            </Card>
          ))
        }
      </Result>
      {skip > 0 && <Button label="Trang trước" onPress={() => set(skip - 50)} />}
      {query.data?.length === 50 && <Button label="Trang sau" onPress={() => set(skip + 50)} />}
    </Page>
  );
}
function Toggle({ label, value, set }: { label: string; value: boolean; set: (b: boolean) => void }) {
  return (
    <View className="flex-row items-center justify-between">
      <Hint>{label}</Hint>
      <Switch accessibilityLabel={label} value={value} onValueChange={set} />
    </View>
  );
}
const split = (s: string) =>
  s
    .split('|')
    .map((v) => v.trim())
    .filter(Boolean);
function Bank({ add }: { add: (q: Question) => void }) {
  const bank = useResource<{ id: string; data: Question }[]>('/question-bank');
  const [prompt, p] = useState(''),
    [type, t] = useState('single'),
    [options, o] = useState(''),
    [key, k] = useState(''),
    [hint, setHint] = useState(''),
    [explanation, e] = useState('');
  const save = useWrite<{ data: Question }>('/question-bank', (r) => {
    add(r.data);
    p('');
    o('');
    k('');
    e('');
    setHint('');
  });
  return (
    <Card className="gap-3">
      <Heading>Ngân hàng câu hỏi</Heading>
      {['Một đáp án', 'Nhiều đáp án', 'Trả lời ngắn'].map((label, i) => {
        const v = ['single', 'multiple', 'short'][i];
        return (
          <Button
            key={v}
            size="sm"
            variant={v === type ? 'primary' : 'soft'}
            label={label}
            onPress={() => t(v)}
          />
        );
      })}
      <TextField label="Câu hỏi" placeholder="Câu hỏi" value={prompt} onChangeText={p} />
      {type !== 'short' && (
        <TextField
          label="Các lựa chọn, cách nhau bằng |"
          placeholder="Lựa chọn"
          value={options}
          onChangeText={o}
        />
      )}
      <TextField
        label="Đáp án đúng, cách nhau bằng |"
        placeholder="Đáp án"
        value={key}
        onChangeText={k}
      />
      <TextField label="Gợi ý hiển thị khi làm bài" value={hint} maxLength={500} onChangeText={setHint} />
      <TextField label="Giải thích" value={explanation} onChangeText={e} />
      <Action
        label="Lưu và thêm câu"
        task={save}
        body={{
          prompt,
          type,
          options: type === 'short' ? [] : split(options),
          key: split(key),
          hint: hint.trim() || undefined,
          explanation,
        }}
      />
      <Result query={bank}>
        {(rows) =>
          rows.map((r) => (
            <Button
              key={r.id}
              label={'+ ' + r.data.prompt}
              variant="ghost"
              onPress={() => add(r.data)}
            />
          ))
        }
      </Result>
    </Card>
  );
}
export function WorkForm({ quiz = false }: { quiz?: boolean }) {
  const { classId } = useLocalSearchParams<{ classId?: string }>();
  const classes = useClasses();
  const [cid, choose] = useState(classId ?? '');
  return (
    <Page title={quiz ? 'Tạo bài kiểm tra' : 'Tạo bài tự luận'}>
      {!cid ? (
        <Result query={classes}>
          {(rows) =>
            rows
              .filter((c) => !c.archived)
              .map((c) => <Button key={c.id} label={c.name} onPress={() => choose(c.id)} />)
          }
        </Result>
      ) : (
        <Editor cid={cid} quiz={quiz} />
      )}
    </Page>
  );
}
function Editor({ cid, quiz }: { cid: string; quiz: boolean }) {
  const [title, t] = useState(''),
    [instructions, i] = useState(''),
    [opens, o] = useState(''),
    [due, d] = useState(''),
    [late, l] = useState(false),
    [resubmit, r] = useState(false),
    [duration, m] = useState('30'),
    [limit, n] = useState('1'),
    [released, p] = useState(false),
    [showKeys, k] = useState(false);
  const [targetIds, targets] = useState<string[]>([]),
    [questions, qs] = useState<Question[]>([]);
  const roster = useRoster(cid);
  const create = useWrite<Work>('/classes/' + cid + '/assignments', (w) =>
    go(R.LECTURER_ASSIGNMENTS.TRACKING, w.id, {}, true),
  );
  const data = {
    title,
    instructions,
    kind: quiz ? 'quiz' : 'essay',
    opensAt: opens ? opens + ':00+07:00' : new Date().toISOString(),
    dueAt: due + ':00+07:00',
    late,
    resubmit,
    duration: Number(duration),
    attemptsAllowed: Number(limit),
    released,
    showKeys,
    questions,
    targetIds,
  };
  return (
    <>
      <TextField label="Tên bài" placeholder="Tên bài" value={title} onChangeText={t} />
      <TextField multiline label="Yêu cầu" placeholder="Yêu cầu" value={instructions} onChangeText={i} />
      <TextField
        label="Mở bài (mặc định ngay, giờ Việt Nam)"
        placeholder="YYYY-MM-DDTHH:mm"
        value={opens}
        onChangeText={o}
      />
      <TextField
        label="Hạn nộp (giờ Việt Nam)"
        placeholder="YYYY-MM-DDTHH:mm"
        value={due}
        onChangeText={d}
      />
      {quiz ? (
        <>
          <TextField label="Thời lượng (phút)" value={duration} onChangeText={m} />
          <TextField label="Số lượt" value={limit} onChangeText={n} />
          <Toggle label="Hiện điểm ngay" value={released} set={p} />
          <Toggle label="Mở đáp án khi hết lượt" value={showKeys} set={k} />
          <Bank add={(q) => qs([...questions, q])} />
          {questions.map((q, j) => (
            <Button
              key={j}
              variant="soft"
              label={'Xóa câu ' + (j + 1) + ' · ' + q.prompt}
              onPress={() => qs(questions.filter((_, v) => v !== j))}
            />
          ))}
        </>
      ) : (
        <>
          <Toggle label="Cho nộp muộn" value={late} set={l} />
          <Toggle label="Cho nộp lại" value={resubmit} set={r} />
        </>
      )}
      <Heading>{targetIds.length ? 'Giao cho sinh viên được chọn' : 'Giao cho cả lớp'}</Heading>
      <Result query={roster}>
        {(rows) =>
          rows.map((s) => (
            <Toggle
              key={s.studentId}
              label={s.student.fullName}
              value={targetIds.includes(s.studentId)}
              set={(v) =>
                targets(v ? [...targetIds, s.studentId] : targetIds.filter((x) => x !== s.studentId))
              }
            />
          ))
        }
      </Result>
      <Action label="Giao bài" task={create} body={{ ...data, published: true }} />
      <Action soft label="Lưu nháp" task={create} body={data} />
    </>
  );
}
function Grade({ s }: { s: Submission }) {
  const g = s.grades[0];
  const [useCriteria, toggle] = useState(false);
  const [criteria, update] = useState([{ title: '', maximum: '', earned: '' }]);
  const rubric = criteria.map((c) => ({
    title: c.title,
    maximum: Number(c.maximum),
    earned: Number(c.earned.replace(',', '.')),
  }));
  const [value, set] = useState(g ? String(g.score) : ''),
    [feedback, f] = useState(g?.feedback ?? '');
  const save = useWrite('/submissions/' + s.id + '/grade'),
    release = useWrite('/submissions/' + s.id + '/release');
  return (
    <>
      <Toggle label="Chấm theo tiêu chí" value={useCriteria} set={toggle} />
      {useCriteria ? (
        <>
          <Hint>Tổng điểm tối đa của các tiêu chí phải bằng 10.</Hint>
          {criteria.map((item, i) => (
            <View key={i} className="gap-2">
              {(['title', 'maximum', 'earned'] as const).map((k, j) => (
                <TextField
                  key={k}
                  label={['Tiêu chí', 'Điểm tối đa', 'Điểm đạt'][j]}
                  value={item[k]}
                  onChangeText={(v) => update(criteria.map((c, n) => (n === i ? { ...c, [k]: v } : c)))}
                />
              ))}
              {criteria.length > 1 && (
                <Button
                  variant="ghost"
                  label="Xóa tiêu chí"
                  onPress={() => update(criteria.filter((_, j) => i !== j))}
                />
              )}
            </View>
          ))}
          {criteria.length < 10 && (
            <Button
              label="Thêm tiêu chí"
              variant="soft"
              onPress={() => update([...criteria, { title: '', maximum: '', earned: '' }])}
            />
          )}
        </>
      ) : (
        <TextField label="Điểm / 10" placeholder="Điểm" value={value} onChangeText={set} />
      )}
      <TextField label="Nhận xét" placeholder="Nhận xét" value={feedback} onChangeText={f} />
      <Action
        label="Lưu điểm"
        task={save}
        disabled={useCriteria ? criteria.some((c) => !c.earned.trim()) : !value.trim()}
        body={useCriteria ? { rubric, feedback } : { score: Number(value.replace(',', '.')), feedback }}
      />
      {g?.state === 'draft' && (
        <>
          <Action label="Công bố điểm" task={release} />
          <Action label="Yêu cầu làm lại" task={release} body={{ redo: true }} soft />
        </>
      )}
    </>
  );
}
function Essay({ w, teacher, submissionId }: { w: Work; teacher: boolean; submissionId?: string }) {
  const canCompose = !w.submissions.length || w.resubmit || w.submissions[0]?.grades[0]?.state === 'returned';
  return (
    <>
      {teacher ? (
        <Heading>Đã nộp · {w.submittedCount}</Heading>
      ) : canCompose && (
        <Button label="Soạn bài làm" onPress={() => go(R.STUDENT_ASSIGNMENTS.ESSAY_COMPOSE, w.id)} />
      )}
      {w.submissions.filter((s) => !teacher || !submissionId || s.id === submissionId).map((s) => (
        <Card className="gap-3" key={s.id}>
          <Heading>
            {s.student.fullName}
            {s.late ? ' · Nộp muộn' : ''}
          </Heading>
          <Text selectable>{s.content}</Text>
          {s.link && <Text selectable>{s.link}</Text>}
          <Attachments
            kind="submission"
            files={s.files}
            id={s.id}
            editable={!teacher && !s.grades.length}
          />
          {s.grades.map((g) => (
            <View key={g.state}>
              <Heading>
                {g.state === 'draft' ? 'Điểm nháp' : g.state === 'returned' ? 'Làm lại' : 'Điểm'} ·{' '}
                {g.score}/10
              </Heading>
              <Text>{g.feedback}</Text>
            </View>
          ))}
          {teacher && <Grade s={s} />}
        </Card>
      ))}
    </>
  );
}
function Quiz({ w, teacher }: { w: Work; teacher: boolean }) {
  const start = useWrite<Attempt>('/assignments/' + w.id + '/attempts', (at) =>
    go(R.STUDENT_ASSIGNMENTS.QUIZ_TAKE, at.id),
  );
  const release = useWrite('/assignments/' + w.id + '/release');
  return (
    <>
      <Hint>
        {w.count} câu · {w.duration} phút · {w.attemptsAllowed} lượt
      </Hint>
      {teacher ? (
        !w.released && <Action label="Công bố kết quả" task={release} />
      ) : (
        <Action task={start} label="Vào làm bài" />
      )}
      {teacher &&
        w.analysis?.map((q, i) => (
          <Hint key={i}>
            {q.prompt} · {q.correct}/{q.finished} lượt trả lời đúng
          </Hint>
        ))}
      {w.attempts.map((at) => (
        <Card
          className="gap-2"
          key={at.id}
          onPress={() => {
            if (!teacher) go(R.STUDENT_ASSIGNMENTS.QUIZ_TAKE, at.id);
          }}
        >
          <Heading>
            {at.student.fullName} · Lượt {at.number}
          </Heading>
          <Hint>
            {!at.finishedAt ? 'Đang làm' : at.score === null ? 'Chờ công bố' : at.score + '/10'}
          </Hint>
          {teacher &&
            at.questions.map((q, j) => (
              <Text key={j}>
                {q.prompt} · {at.answers[j].join(', ')} / {q.key?.join(', ')}
              </Text>
            ))}
        </Card>
      ))}
    </>
  );
}
export function WorkDetail() {
  const { id, submissionId } = useLocalSearchParams<{ id: string; submissionId?: string }>();
  const teacher = useTeacher();
  const query = useResource<Work>('/assignments/' + id, true, 15000);
  const publish = useWrite('/assignments/' + id + '/publish');
  return (
    <Page
      title="Chi tiết bài tập"
      right={
        <Button
          fullWidth={false}
          size="sm"
          variant="soft"
          label="Làm mới"
          onPress={() => void query.refetch()}
        />
      }
    >
      <Result query={query}>
        {(w) => (
          <>
            <Heading>{w.title}</Heading>
            <Text>{w.instructions}</Text>
            <Hint>
              {when(w.opensAt)} – {when(w.dueAt)}
            </Hint>
            {!w.published ? (
              <Action label="Giao bài" task={publish} />
            ) : w.kind === 'essay' ? (
              <Essay w={w} teacher={teacher} submissionId={submissionId} />
            ) : (
              <Quiz w={w} teacher={teacher} />
            )}
          </>
        )}
      </Result>
    </Page>
  );
}
