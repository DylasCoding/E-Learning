import QRCode from 'react-native-qrcode-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View, Switch, Share } from 'react-native';
import { Button, Card, TextField, Avatar, ConfirmModal } from '@/components/ui';
import { Page, Heading, Hint, Result, Action, go } from '@/components/layout/Resource';
import { ROUTES as R } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useResource, useWrite } from '@/services/api/resources';
import { Board } from './Content';
import { useClasses, useClass, useRoster, type Course } from '../services';

export function ClassList({ home = false }: { home?: boolean }) {
  const u = useAuthStore((s) => s.user);
  const teacher = u?.role === 'lecturer';
  const [search, setSearch] = useState('');
  const [skip, setSkip] = useState(0);
  const { archived } = useLocalSearchParams<{ archived?: string }>();
  const onlyArchived = !home && archived === 'true';
  const query = useClasses(search, skip, onlyArchived);
  const requests = useResource<
    { classId: string; status: string; class: { name: string; code: string } }[]
  >('/classes/requests', !teacher && !home, 15000);
  const join = useWrite('/classes/join');
  return (
    <Page
      title={home ? 'Nét Học' : 'Lớp học'}
      tab
      right={
        <Button
          size="sm"
          variant="soft"
          fullWidth={false}
          label="Làm mới"
          onPress={() => {
            void query.refetch();
            if (!teacher && !home) void requests.refetch();
          }}
        />
      }
    >
      {!home && (
        <Button
          variant="ghost"
          label={onlyArchived ? 'Tất cả lớp' : 'Lớp đã lưu trữ'}
          onPress={() => {
            setSkip(0);
            router.setParams({ archived: onlyArchived ? 'false' : 'true' });
          }}
        />
      )}
      {home ? (
        <View className="rounded-[20px] bg-primary p-5 gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[22px] flex-1 font-bold text-white">Xin chào, {u?.fullName}!</Text>
            <Avatar name={u?.fullName || ''} />
          </View>
          <Text className="text-white">
            {teacher ? 'Một ngày dạy học thật ý nghĩa.' : 'Mỗi ngày, tiến xa hơn cùng Nét Học.'}
          </Text>
        </View>
      ) : (
        <TextField
          placeholder="Tìm lớp học"
          value={search}
          onChangeText={(v) => {
            setSearch(v);
            setSkip(0);
          }}
        />
      )}
      <Button
        label={teacher ? 'Tạo lớp học' : 'Tham gia lớp'}
        onPress={() => router.push(teacher ? R.LECTURER_CLASS.CREATE : R.STUDENT_CLASS.JOIN)}
      />
      {!teacher && !home && (
        <Result query={requests} empty="Không có lời mời hoặc yêu cầu">
          {(rows) =>
            rows.map((r) => (
              <Card key={r.classId}>
                <Heading>{r.class.name}</Heading>
                {r.status === 'invited' ? (
                  <Action task={join} label="Nhận lời mời" body={{ code: r.class.code }} />
                ) : (
                  <Hint>{r.status === 'pending' ? 'Chờ duyệt' : 'Đã bị từ chối'}</Hint>
                )}
              </Card>
            ))
          }
        </Result>
      )}
      {home && !teacher && (
        <Button
          label="Bài học ngoại tuyến"
          variant="ghost"
          onPress={() => router.push(R.STUDENT_LESSONS.OFFLINE)}
        />
      )}
      {home && (
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button variant="soft" label="Lịch học" onPress={() => router.push(R.SHARED.CALENDAR)} />
          </View>
          <View className="flex-1">
            <Button
              variant="soft"
              label="Thông báo"
              onPress={() => router.push(R.SHARED.NOTIFICATIONS)}
            />
          </View>
        </View>
      )}
      {home && query.data?.[0] && <Board compact id={query.data[0].id} />}
      <Heading>{teacher ? 'Lớp của tôi' : 'Lớp đã tham gia'}</Heading>
      <Result query={query} empty="Chưa có lớp phù hợp">
        {(rows) =>
          rows.map((c) => (
            <Card
              key={c.id}
              className="gap-2"
              onPress={() => go(teacher ? R.LECTURER_CLASS.DETAIL : R.STUDENT_CLASS.DETAIL, c.id)}
            >
              <Text className="font-semibold text-primary">
                {c.archived ? 'Đã lưu trữ' : c.semester} · {c.subject}
              </Text>
              <Heading>{c.name}</Heading>
              <Hint>
                {c.lecturer.fullName} · {c._count.enrollments} sinh viên
              </Hint>
              <Hint>{[c.scheduleText, c.room].filter(Boolean).join(' · ')}</Hint>
            </Card>
          ))
        }
      </Result>
      {skip > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />}
      {query.data?.length === 50 && (
        <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />
      )}
    </Page>
  );
}

export function Join() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(params.code ?? '');
  const join = useWrite<{ classId: string; status: string }>('/classes/join');
  return (
    <Page title="Tham gia lớp">
      <Heading>Nhập mã lớp học</Heading>
      <Hint>Nhận mã lớp từ giảng viên của bạn.</Hint>
      <TextField
        value={code}
        onChangeText={(v) => {
          join.reset();
          setCode(v.toUpperCase());
        }}
        placeholder="Mã lớp"
        autoCapitalize="characters"
      />
      <Button variant="soft" label="Quét mã QR" onPress={() => router.push(R.STUDENT_CLASS.JOIN_QR)} />
      <Action label="Gửi yêu cầu" task={join} body={{ code }} disabled={!code.trim()} />
      {join.data &&
        (join.data.status === 'active' ? (
          <Button label="Vào lớp" onPress={() => go(R.STUDENT_CLASS.DETAIL, join.data.classId)} />
        ) : (
          <Hint>Đã gửi yêu cầu · Chờ duyệt</Hint>
        ))}
    </Page>
  );
}
function Form({ course }: { course?: Course }) {
  const [fields, set] = useState({
    name: course?.name ?? '',
    subject: course?.subject ?? '',
    semester: course?.semester ?? '',
    room: course?.room ?? '',
    scheduleText: course?.scheduleText ?? '',
    autoJoin: course?.autoJoin ?? false,
  });
  const save = useWrite<Course>(
    course ? '/classes/' + course.id : '/classes',
    (c) => go(R.LECTURER_CLASS.DETAIL, c.id, {}, true),
    course ? 'patch' : 'post',
  );
  return (
    <>
      {(
        [
          ['name', 'Tên lớp'],
          ['subject', 'Môn học'],
          ['semester', 'Học kỳ'],
          ['room', 'Phòng học'],
          ['scheduleText', 'Lịch học'],
        ] as const
      ).map(([k, label]) => (
        <TextField
          key={k}
          value={fields[k]}
          label={label}
          placeholder={label}
          onChangeText={(v) => set({ ...fields, [k]: v })}
        />
      ))}
      <View className="flex-row items-center justify-between">
        <Hint>Tự động duyệt sinh viên</Hint>
        <Switch value={fields.autoJoin} onValueChange={(v) => set({ ...fields, autoJoin: v })} />
      </View>
      <Action task={save} label={course ? 'Lưu thay đổi' : 'Tạo lớp'} body={fields} />
    </>
  );
}
export function ClassForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cls = useClass(id);
  return (
    <Page title={id ? 'Cài đặt lớp' : 'Tạo lớp học'}>
      {id ? <Result query={cls}>{(c) => <Form course={c} />}</Result> : <Form />}
    </Page>
  );
}
export function ClassSpace() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const teacher = useAuthStore((s) => s.user?.role === 'lecturer');
  const cls = useClass(id);
  const [confirm, set] = useState(false);
  const leave = useWrite(
    '/classes/' + id + (teacher ? '' : '/leave'),
    () => router.replace(teacher ? R.LECTURER_TABS.CLASSES : R.STUDENT_TABS.CLASSES),
    teacher ? 'patch' : 'post',
  );
  return (
    <Page title={cls.data?.name ?? 'Thông tin lớp'}>
      <Result query={cls}>
        {(c) => (
          <>
            <Card className="gap-2">
              <Heading>{c.name}</Heading>
              <Hint>
                {c.subject} · {c.semester} · {c.lecturer.fullName}
              </Hint>
              <Hint>
                {c.room} {c.scheduleText}
              </Hint>
              {teacher && (
                <>
                  <Text className="text-primary font-bold text-[20px]">Mã lớp · {c.code}</Text>
                  <QRCode value={c.code} size={132} />
                  <Button
                    variant="soft"
                    label="Chia sẻ mã"
                    onPress={() => void Share.share({ message: c.code })}
                  />
                </>
              )}
              {c.archived && <Hint>Đã lưu trữ</Hint>}
            </Card>
            {teacher ? (
              <>
                <Button label="Quản lý sinh viên" onPress={() => go(R.LECTURER_CLASS.STUDENTS, id)} />
                {!c.archived && (
                  <Button
                    label="Cài đặt lớp"
                    variant="soft"
                    onPress={() => go(R.LECTURER_CLASS.SETTINGS, id)}
                  />
                )}
              </>
            ) : (
              <Roster id={id} />
            )}
            <Button
              label="Bài học"
              variant="soft"
              onPress={() =>
                go(teacher ? R.LECTURER_LESSONS.MANAGE : R.STUDENT_LESSONS.LIST, undefined, {
                  classId: id,
                })
              }
            />
            {teacher && (
              <Button
                label="Bài tập của lớp"
                variant="soft"
                onPress={() => go(R.LECTURER_ASSIGNMENTS.LIST, undefined, { classId: id })}
              />
            )}
            <Button
              variant="soft"
              label="Điểm danh"
              onPress={() =>
                go(teacher ? R.LECTURER_CLASS.ATTENDANCE : R.STUDENT_GRADES.ATTENDANCE, id, {
                  classId: id,
                })
              }
            />
            <Button
              variant="soft"
              label={teacher ? 'Báo cáo lớp' : 'Kết quả học tập'}
              onPress={() =>
                go(teacher ? R.LECTURER_REPORTS.OVERVIEW : R.STUDENT_GRADES.CLASS_DETAIL, id)
              }
            />
            <Board id={id} />
            {!c.archived && (
              <Button
                variant="ghost"
                label={teacher ? 'Lưu trữ lớp' : 'Rời lớp'}
                onPress={() => set(true)}
              />
            )}
            {leave.error && <Hint>Không thể cập nhật. Hãy thử lại.</Hint>}
            <ConfirmModal
              visible={confirm}
              title={teacher ? 'Lưu trữ lớp?' : 'Rời lớp?'}
              description="Bạn sẽ không thể tiếp tục hoạt động trong lớp."
              confirmLabel="Xác nhận"
              onCancel={() => set(false)}
              onConfirm={() => {
                set(false);
                leave.mutate(teacher ? { archived: true } : {});
              }}
            />
          </>
        )}
      </Result>
    </Page>
  );
}
function Roster({ id, pending = false }: { id: string; pending?: boolean }) {
  const [skip, setSkip] = useState(0);
  const rows = useRoster(id, pending ? 'pending' : 'active', true, skip);
  const decide = useWrite('/classes/' + id + '/decision');
  return (
    <>
      <Heading>{pending ? 'Chờ duyệt' : 'Thành viên'}</Heading>
      <Result query={rows}>
        {(members) =>
          members.map((m) => (
            <Card key={m.studentId} className="gap-2">
              <Heading>{m.student.fullName}</Heading>
              <Hint>{m.student.studentCode}</Hint>
              {pending && (
                <>
                  <Action
                    label="Duyệt"
                    task={decide}
                    body={{ studentId: m.studentId, status: 'active' }}
                  />
                  <Action
                    label="Từ chối"
                    task={decide}
                    body={{ studentId: m.studentId, status: 'rejected' }}
                    soft
                  />
                </>
              )}
            </Card>
          ))
        }
      </Result>
      {skip > 0 && <Button label="Trang trước" onPress={() => setSkip(skip - 50)} />}
      {rows.data?.length === 50 && <Button label="Trang sau" onPress={() => setSkip(skip + 50)} />}
    </>
  );
}
export function Students() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [email, set] = useState('');
  const invite = useWrite('/classes/' + id + '/invite', () => set(''));
  return (
    <Page title="Quản lý sinh viên">
      <TextField
        label="Mời sinh viên"
        placeholder="Email"
        value={email}
        onChangeText={set}
        autoCapitalize="none"
      />
      <Action label="Gửi lời mời" task={invite} body={{ email }} disabled={!email} />
      {invite.isSuccess && <Hint>Đã mời sinh viên</Hint>}
      <Roster id={id} pending />
      <Roster id={id} />
    </Page>
  );
}
