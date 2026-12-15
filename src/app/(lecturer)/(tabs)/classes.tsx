import { ClassList } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, FolderOpen, Search } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { NetHocColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { useMockDbStore } from '@/mocks/db';
import { useAuthStore, useDevScenarioStore, useToastStore } from '@/store';

const COVER_1 = require('../../../../assets/figma/lecturer-class-cover.png');
const COVER_2 = require('../../../../assets/figma/lecturer-class-cover-2.png');
const FILTER_BOX_ICON = require('../../../../assets/figma/icon-filter-box.svg');
const SUGGESTION_BOX_ICON = require('../../../../assets/figma/icon-suggestion-box.svg');

export default function LecturerClassesScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ClassList />;
}
function DemoScreen() {
  const { view } = useLocalSearchParams<{ view?: string }>();
  const user = useAuthStore((s) => s.user);
  const classes = useMockDbStore((s) => s.classes);
  const scenario = useDevScenarioStore((s) => s.scenario);
  const showPreset = useToastStore((s) => s.showPreset);

  const lecturerId = user?.role === 'lecturer' ? user.id : 'lec-1';
  const lecturerClasses = useMemo(
    () => classes.filter((c) => c.lecturerId === lecturerId),
    [classes, lecturerId]
  );

  const [mode, setMode] = useState<'active' | 'archived'>(
    view === 'archived' ? 'archived' : 'active'
  );
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('Tất cả');
  const [selectedYear, setSelectedYear] = useState<string>('Tất cả');
  const [filterSheet, setFilterSheet] = useState<'subject' | 'year' | 'mode' | null>(null);

  const subjects = useMemo(() => {
    const uniq = Array.from(new Set(lecturerClasses.map((c) => c.subject)));
    return ['Tất cả', ...uniq];
  }, [lecturerClasses]);

  const years = ['Tất cả', '2026–2027', '2025–2026'];

  const filtered = useMemo(() => {
    if (scenario === 'empty') return [];
    const q = search.trim().toLowerCase();
    return lecturerClasses.filter((c) => {
      if (c.status !== mode) return false;
      if (selectedSubject !== 'Tất cả' && c.subject !== selectedSubject) return false;
      if (selectedYear !== 'Tất cả' && !c.semester.includes(selectedYear)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q)
      );
    });
  }, [lecturerClasses, mode, search, selectedSubject, selectedYear, scenario]);

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* NewAnchorCatalogHeader */}
        <View className="px-5 pt-4 gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] font-bold text-[#2563eb] tracking-wide">NÉT HỌC</Text>
            <View className="bg-[#7dd3fc] px-3 py-0.5 rounded-full">
              <Text className="text-[12px] font-bold text-[#0f172a]">Giảng viên</Text>
            </View>
          </View>
          <Text className="text-[28px] font-bold text-[#0f172a] tracking-[-0.8px] leading-[32px]">
            {mode === 'active' ? 'Lớp đang dạy' : 'Lớp đã lưu trữ'}
          </Text>
          <Text className="text-[14px] text-[#475569]">
            Đồng hành cùng sinh viên, mỗi ngày.
          </Text>
        </View>

        <View className="px-5 pt-[22px] gap-[22px]">
          {/* Search + Filter icon button */}
          <View className="flex-row items-center gap-2.5">
            <View
              className={`flex-1 h-[48px] bg-white border border-[#e2e8f0] px-[14px] flex-row items-center gap-2.5 ${
                mode === 'archived' ? 'rounded-full' : 'rounded-[12px]'
              }`}
            >
              <Search size={20} color={NetHocColors.primary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Tìm lớp hoặc học phần"
                placeholderTextColor={NetHocColors.textSecondary}
                className="flex-1 text-[14px] text-[#0f172a]"
              />
            </View>
            {mode === 'active' && (
              <Pressable
                onPress={() => setFilterSheet('mode')}
                className="w-[48px] h-[48px] rounded-[12px] overflow-hidden items-center justify-center"
              >
                <Image source={FILTER_BOX_ICON} style={{ width: 48, height: 48 }} contentFit="contain" />
              </Pressable>
            )}
          </View>

          {/* Filter Chips */}
          {mode === 'active' ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              <Pressable
                onPress={() => {
                  setSelectedSubject('Tất cả');
                  setSelectedYear('Tất cả');
                }}
                className={`h-[36px] px-[18px] rounded-full items-center justify-center border ${
                  selectedSubject === 'Tất cả' && selectedYear === 'Tất cả'
                    ? 'bg-[#2563eb] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text
                  className={`text-[14px] font-medium ${
                    selectedSubject === 'Tất cả' && selectedYear === 'Tất cả'
                      ? 'text-white'
                      : 'text-[#475569]'
                  }`}
                >
                  Tất cả
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setFilterSheet('subject')}
                className={`h-[36px] px-[18px] rounded-full items-center justify-center border ${
                  selectedSubject !== 'Tất cả'
                    ? 'bg-[#dbeafe] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text
                  className={`text-[14px] font-medium ${
                    selectedSubject !== 'Tất cả' ? 'text-[#2563eb]' : 'text-[#475569]'
                  }`}
                >
                  {selectedSubject === 'Tất cả' ? 'Học phần ⌄' : `${selectedSubject} ⌄`}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setFilterSheet('year')}
                className={`h-[36px] px-[18px] rounded-full items-center justify-center border ${
                  selectedYear !== 'Tất cả'
                    ? 'bg-[#dbeafe] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text
                  className={`text-[14px] font-medium ${
                    selectedYear !== 'Tất cả' ? 'text-[#2563eb]' : 'text-[#475569]'
                  }`}
                >
                  {selectedYear === 'Tất cả' ? 'Năm học ⌄' : `${selectedYear} ⌄`}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setMode('archived')}
                className="h-[36px] px-[14px] rounded-full items-center justify-center bg-white border border-[#e2e8f0]"
              >
                <Text className="text-[14px] font-medium text-[#475569]">Đã lưu trữ</Text>
              </Pressable>
            </ScrollView>
          ) : (
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setMode('active')}
                className="h-[36px] px-[14px] rounded-full items-center justify-center bg-white border border-[#e2e8f0]"
              >
                <Text className="text-[14px] font-medium text-[#475569]">Đang dạy</Text>
              </Pressable>
              <View className="h-[36px] px-[14px] rounded-full items-center justify-center bg-[#2563eb] border border-[#2563eb]">
                <Text className="text-[14px] font-medium text-white">Đã lưu trữ</Text>
              </View>
            </View>
          )}

          {/* Class List */}
          {filtered.length === 0 ? (
            <View className="bg-white rounded-[20px] p-6 items-center gap-3">
              <View className="w-11 h-11 rounded-[12px] bg-[#dbeafe] items-center justify-center">
                <FolderOpen size={22} color={NetHocColors.primary} />
              </View>
              <Text className="text-[17px] font-bold text-[#0f172a] text-center">
                {mode === 'active' ? 'Chưa có lớp học nào' : 'Chưa có lớp đã lưu trữ'}
              </Text>
              <Text className="text-[14px] text-[#475569] text-center leading-[20px]">
                {mode === 'active'
                  ? 'Tạo lớp học đầu tiên để bắt đầu quản lý bài giảng và sinh viên.'
                  : 'Các lớp sau khi lưu trữ sẽ xuất hiện tại đây để bạn tra cứu lại.'}
              </Text>
              {mode === 'active' && (
                <Pressable
                  onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
                  className="w-full h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center mt-1"
                >
                  <Text className="text-[14px] font-semibold text-white">+ Tạo lớp mới</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View className="gap-[18px]">
              {filtered.map((cls, idx) => {
                const isArchived = mode === 'archived';
                return (
                  <View key={cls.id} className="gap-2">
                    <View
                      className={`rounded-[20px] p-[18px] h-[160px] flex-row items-center gap-3 ${
                        isArchived ? 'bg-[#f1f5f9] opacity-70' : 'bg-white'
                      }`}
                    >
                      <View className="flex-1 h-full justify-between">
                        <Text
                          className="text-[17px] font-bold text-[#0f172a] leading-[22px]"
                          numberOfLines={2}
                        >
                          {cls.code} – {cls.name}
                        </Text>
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: ROUTES.LECTURER_CLASS.DETAIL,
                              params: { id: cls.id },
                            })
                          }
                          className={`h-[44px] rounded-[12px] items-center justify-center px-3 ${
                            isArchived ? 'bg-[#475569]' : 'bg-[#2563eb]'
                          }`}
                        >
                          <Text className="text-[14px] font-semibold text-white">
                            {isArchived ? 'Xem lớp' : 'Vào lớp →'}
                          </Text>
                        </Pressable>
                      </View>
                      <Image
                        source={idx % 2 === 0 ? COVER_1 : COVER_2}
                        style={{ flex: 1, height: 124, borderRadius: 12 }}
                        contentFit="cover"
                      />
                    </View>
                    <Text className="px-[18px] text-[12px] text-[#475569]">
                      {isArchived
                        ? `Đã lưu trữ · ${cls.semester} · ${cls.studentCount} sinh viên`
                        : `${cls.studentCount} sinh viên · ${idx === 0 ? 5 : 7} bài chờ chấm`}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Create Class CTA + Suggestion Banner (active mode) */}
          {mode === 'active' && (
            <>
              <Pressable
                onPress={() => router.push(ROUTES.LECTURER_CLASS.CREATE)}
                className="h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
              >
                <Text className="text-[16px] font-semibold text-white">+ Tạo lớp mới</Text>
              </Pressable>

              <View className="bg-[#dbeafe] rounded-[12px] p-4 flex-row items-center gap-3">
                <Image source={SUGGESTION_BOX_ICON} style={{ width: 38, height: 38 }} contentFit="contain" />
                <View className="flex-1 gap-2">
                  <Text className="text-[14px] font-bold text-[#0f172a]">
                    Sẵn sàng cho lớp học mới?
                  </Text>
                  <Pressable
                    onPress={() => showPreset('share')}
                    className="bg-white min-h-[44px] rounded-[12px] px-3 items-center justify-center"
                  >
                    <Text className="text-[14px] font-semibold text-[#2563eb]">
                      Chia sẻ mã lớp với sinh viên →
                    </Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Filter Bottom Sheets */}
      <BottomSheet
        visible={filterSheet !== null}
        title={
          filterSheet === 'subject'
            ? 'Chọn học phần'
            : filterSheet === 'year'
              ? 'Chọn năm học'
              : 'Chế độ hiển thị lớp'
        }
        onClose={() => setFilterSheet(null)}
      >
        <View className="gap-2">
          {filterSheet === 'subject' &&
            subjects.map((subj) => (
              <Pressable
                key={subj}
                onPress={() => {
                  setSelectedSubject(subj);
                  setFilterSheet(null);
                }}
                className={`p-3.5 rounded-[12px] border flex-row items-center justify-between ${
                  selectedSubject === subj
                    ? 'bg-[#dbeafe] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text className="text-[14px] font-medium text-[#0f172a]">{subj}</Text>
                {selectedSubject === subj && (
                  <Check size={18} color={NetHocColors.primary} />
                )}
              </Pressable>
            ))}

          {filterSheet === 'year' &&
            years.map((yr) => (
              <Pressable
                key={yr}
                onPress={() => {
                  setSelectedYear(yr);
                  setFilterSheet(null);
                }}
                className={`p-3.5 rounded-[12px] border flex-row items-center justify-between ${
                  selectedYear === yr
                    ? 'bg-[#dbeafe] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text className="text-[14px] font-medium text-[#0f172a]">{yr}</Text>
                {selectedYear === yr && (
                  <Check size={18} color={NetHocColors.primary} />
                )}
              </Pressable>
            ))}

          {filterSheet === 'mode' && (
            <>
              <Pressable
                onPress={() => {
                  setMode('active');
                  setFilterSheet(null);
                }}
                className={`p-3.5 rounded-[12px] border flex-row items-center justify-between ${
                  mode === 'active'
                    ? 'bg-[#dbeafe] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text className="text-[14px] font-medium text-[#0f172a]">Lớp đang dạy</Text>
                {mode === 'active' && (
                  <Check size={18} color={NetHocColors.primary} />
                )}
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode('archived');
                  setFilterSheet(null);
                }}
                className={`p-3.5 rounded-[12px] border flex-row items-center justify-between ${
                  mode === 'archived'
                    ? 'bg-[#dbeafe] border-[#2563eb]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text className="text-[14px] font-medium text-[#0f172a]">Lớp đã lưu trữ</Text>
                {mode === 'archived' && (
                  <Check size={18} color={NetHocColors.primary} />
                )}
              </Pressable>
            </>
          )}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
