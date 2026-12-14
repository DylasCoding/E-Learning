import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle, CheckCircle2, Copy } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { Button } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useMockDbStore } from '@/mocks';
import { useToastStore } from '@/store';

const EMAIL_OR_CODE_REGEX =
  /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|[0-9]{2}[A-Za-z]{2,4}[0-9]{3,4})$/;

/**
 * F057 — Thêm sinh viên (nhập hàng loạt theo email/MSSV + báo lỗi định dạng dòng)
 */
export default function AddStudentsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const classes = useMockDbStore((s) => s.classes);
  const showToast = useToastStore((s) => s.show);
  const showPreset = useToastStore((s) => s.showPreset);

  const cls = classes.find((c) => c.id === id) ?? classes[0];

  const [rawInput, setRawInput] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const parsedLines = useMemo(() => {
    const lines = rawInput
      .split(/\r?\n/)
      .map((line, index) => ({ lineNumber: index + 1, value: line.trim() }))
      .filter((item) => item.value.length > 0);

    const valid = lines.filter((item) => EMAIL_OR_CODE_REGEX.test(item.value));
    const invalid = lines.filter((item) => !EMAIL_OR_CODE_REGEX.test(item.value));
    return { lines, valid, invalid };
  }, [rawInput]);

  const handleSubmit = () => {
    setHasSubmitted(true);
    if (parsedLines.lines.length === 0) {
      showPreset('required', 'Vui lòng nhập ít nhất 1 email hoặc MSSV');
      return;
    }
    if (parsedLines.invalid.length > 0) {
      showToast(
        `Có ${parsedLines.invalid.length} dòng chưa đúng định dạng, vui lòng kiểm tra lại`,
        'warning'
      );
      return;
    }
    showToast(`Đã gửi lời mời tới ${parsedLines.valid.length} sinh viên`, 'success');
    router.back();
  };

  return (
    <ScreenContainer className="bg-background">
      {/* Header */}
      <View className="h-12 flex-row items-center gap-2 px-5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          className="h-9 w-9 items-start justify-center">
          <Image
            source={require('@/assets/figma/icon-back.svg')}
            style={{ width: 22, height: 22 }}
            contentFit="contain"
          />
        </Pressable>
        <View>
          <Text className="text-[16px] font-bold text-ink-primary">Thêm sinh viên</Text>
          <Text className="text-[12px] text-ink-secondary">{cls.name}</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Quick invite code banner */}
        <View className="flex-row items-center justify-between rounded-[18px] bg-primary-soft p-4">
          <View className="flex-1 gap-0.5 pr-3">
            <Text className="text-[12px] font-semibold text-primary">MÃ THAM GIA NHANH</Text>
            <Text className="text-[18px] font-bold tracking-wider text-ink-primary">
              {cls.code}
            </Text>
            <Text className="text-[12px] text-ink-secondary">
              Sinh viên có thể nhập mã này để tự vào lớp
            </Text>
          </View>
          <Pressable
            onPress={() => showPreset('copy', `Đã sao chép mã lớp ${cls.code}`)}
            className="flex-row items-center gap-1.5 rounded-[12px] bg-primary px-3.5 py-2.5 active:opacity-85">
            <Copy size={14} color="#ffffff" />
            <Text className="text-[12px] font-semibold text-white">Sao chép</Text>
          </Pressable>
        </View>

        {/* Bulk entry card */}
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-bold text-ink-primary">
              Nhập danh sách email hoặc MSSV
            </Text>
            <Text className="text-[12px] text-ink-secondary">Mỗi dòng 1 sinh viên</Text>
          </View>

          <TextInput
            value={rawInput}
            onChangeText={(text) => {
              setRawInput(text);
              if (hasSubmitted) setHasSubmitted(false);
            }}
            multiline
            textAlignVertical="top"
            placeholder={'23ITB042\nnamth.23itb@vku.udn.vn\n23ITB067'}
            placeholderTextColor="#94a3b8"
            className="min-h-[150px] rounded-[14px] border border-border bg-background p-3.5 text-[14px] leading-[22px] text-ink-primary"
          />

          {/* Quick sample buttons for testing valid/invalid states */}
          <View className="flex-row flex-wrap gap-2">
            <Pressable
              onPress={() => {
                setRawInput('23ITB201\nlinhnt.23itb@vku.udn.vn\n23ITB205');
                setHasSubmitted(false);
              }}
              className="rounded-full bg-primary-soft px-3 py-1.5">
              <Text className="text-[12px] font-semibold text-primary">Điền mẫu hợp lệ</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setRawInput('23ITB201\nemail-sai-dinh-dang\n23ITB205\n@@@123');
                setHasSubmitted(true);
              }}
              className="rounded-full bg-[#fef3c7] px-3 py-1.5">
              <Text className="text-[12px] font-semibold text-[#a45309]">
                Thử trạng thái báo lỗi
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Validation Result Summary */}
        {parsedLines.lines.length > 0 ? (
          <View className="gap-2.5">
            {parsedLines.valid.length > 0 ? (
              <View className="flex-row items-center gap-2.5 rounded-[14px] bg-[#dcfce7] px-4 py-3">
                <CheckCircle2 size={18} color={NetHocColors.success} />
                <Text className="flex-1 text-[13px] font-semibold text-[#15803d]">
                  {parsedLines.valid.length} sinh viên hợp lệ sẵn sàng thêm vào lớp
                </Text>
              </View>
            ) : null}

            {(hasSubmitted || parsedLines.invalid.length > 0) &&
            parsedLines.invalid.length > 0 ? (
              <View className="gap-2 rounded-[16px] bg-[#fee2e2] p-4">
                <View className="flex-row items-center gap-2">
                  <AlertCircle size={18} color={NetHocColors.error} />
                  <Text className="text-[13px] font-bold text-[#b91c1c]">
                    {parsedLines.invalid.length} dòng không hợp lệ
                  </Text>
                </View>
                {parsedLines.invalid.map((item) => (
                  <Text
                    key={`${item.lineNumber}-${item.value}`}
                    className="text-[12px] text-[#b91c1c]">
                    • Dòng {item.lineNumber}: &ldquo;{item.value}&rdquo; — Sai định dạng email/MSSV
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Submit CTA */}
      <View className="border-t border-border bg-surface px-5 pb-4 pt-3">
        <Button
          label={
            parsedLines.valid.length > 0
              ? `Thêm ${parsedLines.valid.length} sinh viên vào lớp`
              : 'Thêm sinh viên vào lớp'
          }
          onPress={handleSubmit}
        />
      </View>
    </ScreenContainer>
  );
}
