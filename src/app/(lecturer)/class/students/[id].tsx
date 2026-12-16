import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Result } from '@/components/layout/Resource';
import { ConfirmModal } from '@/components/ui';
import { LecturerClassTabs } from '@/features/classes/components/LecturerClassTabs';
import { courseTitle, useClass, type Member } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { errorMessage } from '@/services/api/query';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useToastStore } from '@/store';
import {
  getInitials,
  INITIAL_CLASS_STUDENTS,
  type LecturerStudentItem,
} from '@/features/lecturer/mockData';

const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('@/assets/figma/icon-more-vertical.svg');

type Row = Pick<LecturerStudentItem, 'id' | 'name' | 'requestedAt'>;

export default function LecturerStudentsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const demo = APP_CONFIG.useMockApi;
  const course = useClass(demo ? '' : id, true);
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);
  const cls = demo ? classes.find((c) => c.id === id) ?? classes[0]
    : course.data && { ...course.data, studentCount: course.data._count.enrollments };
  const archived = !demo && course.data?.archived;
  const [skip, setSkip] = useState(0);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [students, setStudents] = useState<LecturerStudentItem[]>(demo ? INITIAL_CLASS_STUDENTS : []);
  const [tab, setTab] = useState<'all' | 'pending'>('all');
  const [query, setQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Row | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students]
  );
  const pendingStudents = useMemo(
    () => students.filter((s) => s.status === 'pending'),
    [students]
  );

  const mockRows = useMemo(() => {
    const source = tab === 'all' ? activeStudents : pendingStudents;
    const q = query.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [tab, activeStudents, pendingStudents, query]);

  const base = '/classes/' + id;
  const rows = useResource<Member[]>(base + '/enrollments?' + new URLSearchParams({
    status: tab === 'all' ? 'active' : 'pending', skip: String(skip), search: query.trim(),
  }), !!course.data && !demo, undefined, true);
  const pending = demo ? pendingStudents.length : course.data?.pendingCount ?? 0;
  const visibleStudents: Row[] = demo ? mockRows : (rows.data ?? []).map((m) => ({
    id: m.studentId, name: m.student.fullName,
    requestedAt: 'Yêu cầu · ' + new Date(m.updatedAt).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
    }),
  }));
  const selectTab = (value: typeof tab) => {
    setSkip(0);
    setTab(value);
  };
  const decision = useWrite<{ status: string }>(base + '/decision', ({ status }) => {
    selectTab('all');
    setQuery('');
    showToast(status === 'active' ? 'Đã duyệt yêu cầu.' : 'Đã từ chối yêu cầu.', 'success');
  });
  const remove = useWrite(base + '/enrollments/' + removing?.id + '/remove', () => {
    setRemoving(null);
    setSkip(0);
    showToast('Đã xóa sinh viên khỏi lớp.', 'success');
  });
  const decide = (student: Row, status: 'active' | 'rejected') => {
    if (!demo) return decision.mutate({ studentId: student.id, status });
    setStudents((prev) => status === 'active'
      ? prev.map((s) => s.id === student.id ? { ...s, status } : s)
      : prev.filter((s) => s.id !== student.id));
    selectTab('all');
  };
  const confirmRemove = () => {
    if (!demo) return remove.mutate({});
    setStudents((prev) => prev.filter((s) => s.id !== removing?.id));
    setRemoving(null);
  };
  if (!cls) return <ScreenContainer><Result query={course}>{() => null}</Result></ScreenContainer>;
  return (
    <ScreenContainer className="bg-[#f8fafc]">
      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Block (#f8fafc) */}
        <View className="bg-[#f8fafc]">
          <View className="h-[44px] px-5 justify-center">
            <Pressable
              onPress={() => router.back()}
              className="w-[44px] h-[44px] items-start justify-center"
            >
              <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
            </Pressable>
          </View>

          <View className="px-5 pt-4 gap-2">
            <View className="flex-row items-center justify-between h-[21px]">
              <Text className="text-[12px] font-bold text-[#2563eb] tracking-wide">NÉT HỌC</Text>
              <View className="bg-[#7dd3fc] px-3 py-0.5 rounded-full">
                <Text className="font-sans text-[12px] text-[#0f172a]">Giảng viên</Text>
              </View>
            </View>
            <Text className="text-[28px] font-bold text-[#0f172a] tracking-[-0.8px] leading-[32px]">
              Sinh viên trong lớp
            </Text>
            <Text className="font-sans text-[14px] leading-[20px] text-[#0f172a]">
              {courseTitle(cls)} · {cls.studentCount} sinh viên
            </Text>
          </View>
        </View>

        {/* Page Body (white surface matching Figma F056) */}
        <View className="px-5 pt-[22px] gap-[22px] bg-white">
          {/* Pill Search Input */}
          <View className="h-[48px] bg-white border border-[#e2e8f0] rounded-full px-4 justify-center">
            <TextInput
              value={query}
              maxLength={120}
              onChangeText={(text) => { setSkip(0); setQuery(text); }}
              placeholder="Tìm tên, email hoặc SĐT"
              placeholderTextColor={ '#475569' }
              className="text-[14px] text-[#0f172a]"
            />
          </View>

          {/* 2 Filter Chips */}
          <View className="flex-row items-center min-h-[44px] gap-2">
            <Pressable
              onPress={() => selectTab('all')}
              className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
                tab === 'all'
                  ? 'bg-[#2563eb] border-[#2563eb]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
            >
              <Text
                className={`text-[14px] font-medium ${
                  tab === 'all' ? 'text-white' : 'text-[#475569]'
                }`}
              >
                Tất cả ({cls.studentCount})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => selectTab('pending')}
              className={`h-[36px] px-[14px] rounded-full items-center justify-center border ${
                tab === 'pending'
                  ? 'bg-[#2563eb] border-[#2563eb]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
            >
              <Text
                className={`text-[14px] font-medium ${
                  tab === 'pending' ? 'text-white' : 'text-[#475569]'
                }`}
              >
                Chờ duyệt ({pending})
              </Text>
            </Pressable>
          </View>

          {/* Status Banner */}
          {pending > 0 && (
            <Pressable
              onPress={() => selectTab('pending')}
              className="bg-[#dbeafe] h-[50px] rounded-[12px] px-[14px] flex-row items-center gap-2.5"
            >
              <Text className="font-sans text-[18px] text-[#0f172a]">↗</Text>
              <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
                {pending} yêu cầu tham gia chờ duyệt
              </Text>
            </Pressable>
          )}

          {/* Section Title */}
          <Text className="text-[19px] leading-[23px] font-bold text-[#0f172a]">
            {tab === 'all' ? 'Danh sách sinh viên' : 'Yêu cầu tham gia'}
          </Text>

          {/* Rows */}
          {decision.error && <Text accessibilityRole="alert" className="text-danger">{errorMessage(decision.error)}</Text>}
          {!demo && (rows.error || !rows.data) ? <Result query={rows}>{() => null}</Result> : visibleStudents.length === 0 ? (
            <View className="py-10 items-center">
              <Text className="font-sans text-[14px] text-[#475569]">
                {tab === 'all'
                  ? 'Không tìm thấy sinh viên phù hợp.'
                  : 'Không có yêu cầu tham gia nào đang chờ duyệt.'}
              </Text>
            </View>
          ) : tab === 'all' ? (
            <View className="gap-[22px]">
              {visibleStudents.map((stu) => (
                <Pressable
                  key={stu.id}
                  onPress={() =>
                    router.push({
                      pathname: ROUTES.LECTURER_CLASS.STUDENT_PROFILE,
                      params: { id: stu.id, classId: cls.id },
                    })
                  }
                  className="flex-row items-center gap-3 h-[72px]"
                >
                  <View className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] border border-[#e2e8f0] items-center justify-center">
                    <Text className="text-[14px] font-semibold text-[#0f172a]">
                      {getInitials(stu.name)}
                    </Text>
                  </View>

                  <View className="flex-1 gap-1">
                    <Text className="font-sans text-[14px] text-[#0f172a]">{stu.name}</Text>
                    <Text className="font-sans text-[12px] text-[#475569]">Đang học</Text>
                  </View>

                  <Pressable
                    accessibilityLabel={`Tùy chọn ${stu.name}`}
                    onPress={(event) => { event.stopPropagation(); setSelectedStudent(stu); }}
                    className="w-[44px] h-[44px] rounded-full bg-[#f1f5f9] items-center justify-center"
                  >
                    <Image source={MORE_ICON} style={{ width: 18, height: 18 }} contentFit="contain" />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          ) : (
            <View className="gap-[22px]">
              {visibleStudents.map((stu) => (
                <View
                  key={stu.id}
                  className="bg-white rounded-[20px] p-4 gap-3 min-h-[147px]"
                  style={{
                    shadowColor: '#0f172a',
                    shadowOpacity: 0.04,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 1,
                  }}
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-[40px] h-[40px] rounded-full bg-[#dbeafe] border border-[#e2e8f0] items-center justify-center">
                      <Text className="text-[14px] font-semibold text-[#0f172a]">
                        {getInitials(stu.name)}
                      </Text>
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="text-[17px] font-bold text-[#0f172a]">{stu.name}</Text>
                      <Text className="font-sans text-[12px] text-[#475569]">
                        {stu.requestedAt}
                      </Text>
                    </View>
                  </View>

                  {!archived && <View className="flex-row gap-3">
                    <Pressable
                      disabled={decision.isPending}
                      onPress={() => decide(stu, 'active')}
                      className="flex-1 h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
                    >
                      <Text className="text-[14px] font-semibold text-white">Duyệt</Text>
                    </Pressable>
                    <Pressable
                      disabled={decision.isPending}
                      onPress={() => decide(stu, 'rejected')}
                      className="flex-1 h-[52px] rounded-[12px] bg-[#b91c1c] items-center justify-center"
                    >
                      <Text className="text-[14px] font-semibold text-white">Từ chối</Text>
                    </Pressable>
                  </View>}
                </View>
              ))}
            </View>
          )}
          {skip > 0 && <Pressable onPress={() => setSkip(skip - 50)}><Text className="py-3 text-primary">Trang trước</Text></Pressable>}
          {rows.data?.length === 50 && <Pressable onPress={() => setSkip(skip + 50)}><Text className="py-3 text-primary">Trang sau</Text></Pressable>}
        </View>
      </ScrollView>

      {/* Fixed Primary Action */}
      {!archived && <View className="bg-[#f8fafc] px-5 pt-3 pb-3">
        <Pressable
          onPress={() =>
            router.push({ pathname: ROUTES.LECTURER_CLASS.ADD_STUDENTS, params: { id: cls.id } })
          }
          className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-white">+ Thêm sinh viên</Text>
        </Pressable>
      </View>}
      <LecturerClassTabs />

      {/* Student row options BottomSheet */}
      <BottomSheet
        visible={selectedStudent !== null}
        title={selectedStudent?.name ?? 'Tùy chọn sinh viên'}
        onClose={() => setSelectedStudent(null)}
      >
        {selectedStudent && (
          <View className="gap-2">
            <Pressable
              onPress={() => {
                const target = selectedStudent;
                setSelectedStudent(null);
                router.push({
                  pathname: ROUTES.LECTURER_CLASS.STUDENT_PROFILE,
                  params: { id: target.id, classId: cls.id },
                });
              }}
              className="p-3.5 rounded-[12px] bg-[#f8fafc]"
            >
              <Text className="text-[14px] font-semibold text-[#0f172a]">
                Xem hồ sơ sinh viên
              </Text>
            </Pressable>
            {!archived && <Pressable onPress={() => {
              remove.reset();
              setRemoving(selectedStudent);
              setSelectedStudent(null);
            }}
              className="p-3.5 rounded-[12px] bg-[#fee2e2]"
            >
              <Text className="text-[14px] font-semibold text-[#b91c1c]">
                Xóa khỏi lớp học
              </Text>
            </Pressable>}
          </View>
        )}
      </BottomSheet>
      <ConfirmModal visible={!!removing} title="Xóa khỏi lớp học?"
        description={remove.error ? errorMessage(remove.error) : removing?.name}
        loading={remove.isPending} onCancel={() => { if (!remove.isPending) setRemoving(null); }}
        onConfirm={confirmRemove} />
    </ScreenContainer>
  );
}
