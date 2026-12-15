import { Attachments, type Meta } from '@/components/ui/Attachments';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/services/api';
import { Text, Platform } from 'react-native';
import { Button, Card, TextField } from '@/components/ui';
import { Page, Heading, Hint, Result, Action } from '@/components/layout/Resource';
import { useAuthStore } from '@/store/useAuthStore';
import { useResource, useWrite } from '@/services/api/resources';
import { useClasses, useRoster } from '@/features/classes';

type Meeting = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  attendance: { studentId: string; status: string }[];
  leaves: { files: Meta[]; id: string; reason: string; student: { fullName: string }; status: string }[];
};
export type ReportData = {
  className: string;
  submitted: number;
  expected: number;
  distribution: number[];
  total: number;
  rows: {
    student: { id: string; fullName: string };
    counts: Record<string, number>;
    completed: number;
    lessons: number;
    firstLesson: boolean;
    average: number | null;
    atRisk: boolean;
    grades: { id: string; title: string; submitted: boolean; score: number | null }[];
  }[];
};
const labels: Record<string, string> = {
  absent: 'Vắng',
  late: 'Trễ',
  present: 'Có mặt',
  excused: 'Có phép',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  pending: 'Chờ duyệt',
  cancelled: 'Đã hủy',
};
const local = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
export function LearningView({ report = false, risk = false }: { report?: boolean; risk?: boolean }) {
  const params = useLocalSearchParams<{ classId?: string; id?: string }>();
  const [id, set] = useState(params.classId || params.id || '');
  const classes = useClasses();
  const teacher = useAuthStore((s) => s.user?.role === 'lecturer');
  return (
    <Page title={report ? (teacher ? 'Báo cáo lớp' : 'Kết quả học tập') : 'Điểm danh và nghỉ học'}>
      {!id ? (
        <Result query={classes}>
          {(rows) => rows.map((c) => <Button key={c.id} label={c.name} onPress={() => set(c.id)} />)}
        </Result>
      ) : report ? (
        <Report id={id} risk={risk} teacher={teacher} />
      ) : (
        <Sessions id={id} teacher={teacher} />
      )}
    </Page>
  );
}
function Sessions({ id, teacher }: { id: string; teacher: boolean }) {
  const path = '/classes/' + id + '/sessions';
  const sessions = useResource<Meeting[]>(path, true, 15000);
  const [title, t] = useState(''),
    [start, s] = useState(''),
    [end, e] = useState('');
  const create = useWrite(path, () => t(''));
  return (
    <>
      {teacher && (
        <Card className="gap-3">
          <Heading>Tạo buổi học</Heading>
          <TextField label="Tên buổi học" placeholder="Tên buổi học" value={title} onChangeText={t} />
          <TextField
            label="Bắt đầu (giờ Việt Nam)"
            placeholder="YYYY-MM-DDTHH:mm"
            value={start}
            onChangeText={s}
          />
          <TextField label="Kết thúc" placeholder="YYYY-MM-DDTHH:mm" value={end} onChangeText={e} />
          <Action
            label="Tạo buổi học"
            task={create}
            body={{ title, startsAt: start + ':00+07:00', endsAt: end + ':00+07:00' }}
          />
        </Card>
      )}
      <Result query={sessions}>
        {(rows) => rows.map((m) => <MeetingCard key={m.id} m={m} teacher={teacher} id={id} />)}
      </Result>
    </>
  );
}
function MeetingCard({ m, id, teacher }: { m: Meeting; id: string; teacher: boolean }) {
  const roster = useRoster(id, 'active', teacher);
  const [marks, set] = useState<Record<string, string>>({}),
    [reason, r] = useState('');
  const save = useWrite('/sessions/' + m.id + '/attendance', () => set({}));
  const leave = useWrite('/sessions/' + m.id + '/leave', () => r(''));
  const statuses = ['present', 'late', 'absent', 'excused'];
  const status = (sid: string) => marks[sid] ?? m.attendance.find((a) => a.studentId === sid)?.status;
  return (
    <Card className="gap-3">
      <Heading>{m.title}</Heading>
      <Hint>
        {local(m.startsAt)} – {local(m.endsAt)}
      </Hint>
      {teacher ? (
        <Result query={roster}>
          {(members) => (
            <>
              {members.map(({ studentId: s, student }) => (
                <Button
                  variant="soft"
                  label={student.fullName + ' · ' + (labels[status(s) ?? ''] ?? 'Chưa chọn')}
                  key={s}
                  onPress={() =>
                    set({ ...marks, [s]: statuses[(statuses.indexOf(status(s) ?? '') + 1) % 4] })
                  }
                />
              ))}
              <Action
                label="Lưu điểm danh"
                task={save}
                disabled={!Object.keys(marks).length}
                body={{
                  records: Object.entries(marks).map(([studentId, status]) => ({ studentId, status })),
                }}
              />
              {save.isSuccess && <Hint>Đã lưu điểm danh</Hint>}
            </>
          )}
        </Result>
      ) : (
        <>
          <Heading>{labels[m.attendance[0]?.status] ?? 'Chưa điểm danh'}</Heading>
          {!m.leaves.some((l) => l.status !== 'cancelled') && (
            <>
              <TextField label="Lý do nghỉ" placeholder="Lý do nghỉ" value={reason} onChangeText={r} />
              <Action label="Gửi đơn xin nghỉ" task={leave} body={{ reason }} />
            </>
          )}
        </>
      )}
      {m.leaves.map((l) => (
        <Decision key={l.id} item={l} teacher={teacher} />
      ))}
    </Card>
  );
}
function Decision({ item, teacher }: { item: Meeting['leaves'][number]; teacher: boolean }) {
  const task = useWrite('/leave/' + item.id);
  return (
    <>
      <Text>
        {item.student.fullName} · {item.reason} · {labels[item.status]}
      </Text>
      <Attachments
        files={item.files}
        kind="leave"
        id={item.id}
        editable={!teacher && item.status === 'pending'}
      />
      {item.status === 'pending' &&
        (teacher ? (
          <>
            <Action task={task} label="Duyệt nghỉ" body={{ status: 'approved' }} />
            <Action task={task} soft label="Từ chối" body={{ status: 'rejected' }} />
          </>
        ) : (
          <Action task={task} label="Hủy đơn" body={{ status: 'cancelled' }} />
        ))}
    </>
  );
}
function Report({ id, risk, teacher }: { id: string; risk: boolean; teacher: boolean }) {
  const [from, f] = useState(''),
    [to, t] = useState(''),
    [filter, set] = useState(''),
    [skip, page] = useState(0);
  const download = useMutation({
    mutationFn: async (type: string) => {
      const bytes = await apiClient.get<ArrayBuffer>(
        '/classes/' + id + '/export/' + type + filter.replace('&', '?'),
        { binary: true },
      );
      const name = 'nethoc-report.' + type;
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(
          new Blob([bytes], {
            type:
              type === 'pdf'
                ? 'application/pdf'
                : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          }),
        );
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        const file = new File(Paths.cache, name);
        file.write(new Uint8Array(bytes));
        try {
          await Sharing.shareAsync(file.uri);
        } finally {
          if (file.exists) file.delete();
        }
      }
    },
  });
  const params = '?skip=' + skip + filter;
  const query = useResource<ReportData>('/classes/' + id + '/report' + params);
  return (
    <>
      {teacher && (
        <>
          <TextField label="Từ ngày" value={from} onChangeText={f} placeholder="YYYY-MM-DD" />
          <TextField label="Đến trước ngày" value={to} onChangeText={t} placeholder="YYYY-MM-DD" />
          <Button
            label="Lọc báo cáo"
            variant="soft"
            onPress={() => {
              page(0);
              set(
                (from ? '&from=' + from + 'T00:00:00%2B07:00' : '') +
                  (to ? '&to=' + to + 'T00:00:00%2B07:00' : ''),
              );
            }}
          />
        </>
      )}
      {teacher && (
        <>
          <Button label="Xuất PDF" loading={download.isPending} onPress={() => download.mutate('pdf')} />
          <Button
            label="Xuất Excel"
            variant="soft"
            loading={download.isPending}
            onPress={() => download.mutate('xlsx')}
          />
          {download.isError && <Hint>Không thể xuất báo cáo. Vui lòng thử lại.</Hint>}
        </>
      )}
      <Result query={query}>
        {(data) => (
          <>
            <Heading>{data.className}</Heading>
            <Hint>
              Đã nộp {data.submitted}/{data.expected}
              {data.expected > 0 && ' (' + Math.round((100 * data.submitted) / data.expected) + '%)'}
              {' · Phân bố điểm '}(&lt;5 / 5–&lt;8 / ≥8) ·{' '}
              {data.distribution.join(' / ')}
            </Hint>
            {!data.rows.some((v) => !risk || v.atRisk) && <Hint>Chưa có dữ liệu</Hint>}
            {data.rows
              .filter((v) => !risk || v.atRisk)
              .map((row) => (
                <Card key={row.student.id} className="gap-2">
                  <Heading>{row.student.fullName}</Heading>
                  <Text>Trung bình · {row.average?.toFixed(2) ?? 'Chưa có điểm'}</Text>
                  {row.atRisk && <Text className="text-danger">Cần quan tâm</Text>}
                  <Hint>
                    Đã học {row.completed}/{row.lessons} bài{' '}
                    {row.firstLesson ? '· Huy hiệu Khởi đầu' : ''}
                  </Hint>
                  <Hint>
                    {Object.entries(row.counts)
                      .map(([k, n]) => labels[k] + ' ' + n)
                      .join(' · ')}
                  </Hint>
                  {row.grades.map((g) => (
                    <Text key={g.id}>
                      {g.title} · {g.score ?? (g.submitted ? 'Đã nộp' : 'Chưa nộp')}
                    </Text>
                  ))}
                </Card>
              ))}
            {skip > 0 && <Button label="Trang trước" onPress={() => page(skip - 50)} />}
            {skip + 50 < data.total && <Button label="Trang sau" onPress={() => page(skip + 50)} />}
          </>
        )}
      </Result>
    </>
  );
}
