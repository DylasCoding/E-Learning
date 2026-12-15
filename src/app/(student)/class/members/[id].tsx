import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Action, go, Result } from '@/components/layout/Resource';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { ClassHeader, ClassPerson, ClassSearch } from '@/features/classes/components/StudentBoard';
import { useClass, type Member } from '@/features/classes/services';
import { useResource, useWrite } from '@/services/api/resources';
import { useAuthStore } from '@/store/useAuthStore';

export default function ClassMembers() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user?.id);
  const course = useClass(id);
  const [search, setSearch] = useState('');
  const [skip, setSkip] = useState(0);
  const path = '/classes/' + id;
  const roster = useResource<Member[]>(path + '/enrollments?status=active&skip=' + skip +
    '&search=' + encodeURIComponent(search.trim()), !!id);
  const chat = useWrite<{ id: string }>(path + '/conversations', (thread) => go(ROUTES.SHARED.CHAT_DIRECT, thread.id));
  return <ScreenContainer bottomSafeArea>
    <ClassHeader title="Thành viên lớp" />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 20 }}>
      <Result query={course}>{(c) => <>
        <ClassSearch title="Cùng nhau tiến bộ." name={c.name} placeholder="Tìm tên thành viên"
          value={search} change={(s) => { setSkip(0); setSearch(s); }} />
        {c.lecturer.fullName.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')) && <>
          <Text className="text-[18px] font-semibold text-ink-primary">Giảng viên · 1</Text>
          <View className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            <Pressable disabled={c.archived || chat.isPending} onPress={() => chat.mutate({ peerId: c.lecturer.id })}
              className="flex-row items-center gap-[12px]">
              <ClassPerson />
              <View className="flex-1 gap-[4px]">
                <Text className="text-[14px] font-semibold leading-[20px] text-ink-primary">{c.lecturer.fullName}</Text>
                <Text className="text-[12px] text-ink-secondary">Giảng viên chủ lớp</Text>
              </View>
            </Pressable>
            <Action label="Nhắn tin với giảng viên" disabled={c.archived} task={chat} body={{ peerId: c.lecturer.id }} />
          </View>
        </>}
        <View className="flex-row items-center justify-between">
          <Text className="text-[18px] font-semibold text-ink-primary">Sinh viên · {c._count.enrollments}</Text>
          <Text className="text-[12px] font-semibold text-primary">A – Z</Text>
        </View>
        <Result query={roster} empty="Không tìm thấy sinh viên">{(members) => (
          <View className="gap-[12px] rounded-[20px] bg-surface p-[16px]">
            {members.map(({ student }) => (
              <View key={student.id} className="flex-row items-center gap-[12px]">
                <ClassPerson />
                <View className="flex-1 gap-[4px]">
                  <Text className="text-[14px] font-semibold leading-[20px] text-ink-primary">{student.fullName}</Text>
                  <Text className="text-[12px] text-ink-secondary">{student.id === user ? 'Bạn · ' : ''}Sinh viên</Text>
                </View>
                {student.id === user && <Text className="text-[14px] text-primary">Bạn</Text>}
              </View>
            ))}
          </View>
        )}</Result>
        {skip > 0 && <Button variant="ghost" label="Trang trước" onPress={() => setSkip(skip - 50)} />}
        {roster.data?.length === 50 && <Button variant="ghost" label="Trang sau" onPress={() => setSkip(skip + 50)} />}
      </>}</Result>
    </ScrollView>
  </ScreenContainer>;
}
