import { SettingsView } from '@/features/profile';
import { APP_CONFIG } from '@/constants/config';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/layout';
import { AppHeader, Button, TextField } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';
import { useToastStore } from '@/store';

/**
 * F105 — Form liên hệ hỗ trợ
 */
export default function SupportFormScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <SettingsView mode="support" />;
}
function DemoScreen() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);

  const handleSubmit = () => {
    if (!subject.trim() || !message.trim()) {
      showPreset('required');
      return;
    }
    showToast('Đã gửi yêu cầu hỗ trợ thành công', 'success');
    if (router.canGoBack()) router.back();
  };

  return (
    <ScreenContainer className="bg-background">
      <AppHeader title="Liên hệ hỗ trợ" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1 px-5 pt-5"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
          <View className="flex-1 justify-between gap-6">
            <View className="gap-4">
              <TextField
                label="Chủ đề cần hỗ trợ"
                required
                value={subject}
                onChangeText={setSubject}
                placeholder="Ví dụ: Không thể nộp tệp bài tập"
              />

              <View className="gap-1.5">
                <Text className="text-[13px] font-semibold text-ink-primary">
                  Mô tả chi tiết <Text className="text-danger">*</Text>
                </Text>
                <TextInput
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Mô tả vấn đề bạn đang gặp phải..."
                  placeholderTextColor={NetHocColors.textMuted}
                  className="min-h-[130px] rounded-[12px] border border-border bg-surface p-3.5 text-[14px] text-ink-primary"
                />
              </View>
            </View>

            <Button label="Gửi yêu cầu" onPress={handleSubmit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
