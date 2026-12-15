import { ClassSpace } from '@/features/classes';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ROUTES } from '@/constants/routes';
import { useToastStore } from '@/store';

const CLASS_COVER = require('../../../../assets/figma/lecturer-class-cover.png');
const BACK_ICON = require('../../../../assets/figma/icon-back.svg');
const MORE_ICON = require('../../../../assets/figma/icon-more-vertical.svg');
const CHECK_SUCCESS_ICON = require('../../../../assets/figma/icon-check-success.svg');
const QR_CODE_SVG = require('../../../../assets/figma/qr-code.svg');

export default function LecturerCreateClassSuccessScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <ClassSpace />;
}
function DemoScreen() {
  const { id, name, code } = useLocalSearchParams<{
    id?: string;
    name?: string;
    code?: string;
  }>();
  const showPreset = useToastStore((s) => s.showPreset);

  const classCode = code || 'K7M2QX';
  const className = name || 'Thiết kế giao diện UX01';
  const joinLink = `nethoc.vn/join/${classCode}`;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* Teacher Header */}
      <View className="bg-white h-[56px] px-5 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="w-[44px] h-[44px] items-start justify-center"
        >
          <Image source={BACK_ICON} style={{ width: 24, height: 24 }} contentFit="contain" />
        </Pressable>
        <Text className="flex-1 text-[14px] font-semibold text-[#0f172a]">
          Lớp học đã sẵn sàng
        </Text>
        <View className="w-[44px] h-[44px] items-center justify-center">
          <Image source={MORE_ICON} style={{ width: 20, height: 20 }} contentFit="contain" />
        </View>
      </View>

      <ScrollView
        className="flex-1 bg-[#f8fafc]"
        contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Success row */}
        <View className="flex-row items-center gap-3">
          <Image source={CHECK_SUCCESS_ICON} style={{ width: 32, height: 32 }} contentFit="contain" />
          <Text className="flex-1 text-[24px] font-bold text-[#0f172a]">
            Tạo lớp thành công
          </Text>
        </View>

        {/* Class Cover Hero */}
        <View className="h-[172px] rounded-[20px] overflow-hidden bg-[#dbeafe] relative">
          <Image
            source={CLASS_COVER}
            style={{ width: '100%', height: '100%', position: 'absolute' }}
            contentFit="cover"
          />
          <View className="bg-[#dbeafe] w-[184px] h-full pl-5 pr-3 py-6 justify-between rounded-r-[20px]">
            <View className="self-start bg-[#7dd3fc] px-3 py-1.5 rounded-full">
              <Text className="text-[12px] font-bold text-[#0f172a]">Lớp học mới</Text>
            </View>
            <Text
              className="text-[22px] font-bold text-[#0f172a] leading-[28px]"
              numberOfLines={3}
            >
              {className}
            </Text>
          </View>
        </View>

        <Text className="text-[14px] text-[#475569] leading-[20px]">
          Gửi mã lớp hoặc liên kết bên dưới để mời sinh viên tham gia.
        </Text>

        {/* QR Invitation Card */}
        <View className="bg-white border border-[#e2e8f0] rounded-[20px] p-4 items-center gap-2">
          <Image source={QR_CODE_SVG} style={{ width: 116, height: 116 }} contentFit="contain" />
          <Text className="text-[24px] font-bold text-[#2563eb] tracking-[1px]">
            {classCode}
          </Text>
          <Text className="text-[12px] text-[#2563eb]">{joinLink}</Text>
        </View>

        {/* Row 1: Sao chép | Chia sẻ */}
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => showPreset('copy')}
            className="flex-1 h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Sao chép</Text>
          </Pressable>
          <Pressable
            onPress={() => showPreset('share')}
            className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Chia sẻ</Text>
          </Pressable>
        </View>

        {/* Row 2: Zalo | Messenger */}
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => showPreset('share')}
            className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Zalo</Text>
          </Pressable>
          <Pressable
            onPress={() => showPreset('share')}
            className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Messenger</Text>
          </Pressable>
        </View>

        {/* Row 3: Vào lớp -> (pill outline) */}
        <Pressable
          onPress={() =>
            router.replace({
              pathname: ROUTES.LECTURER_CLASS.DETAIL,
              params: { id: id || 'cls-ux01' },
            })
          }
          className="h-[52px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-[#2563eb]">Vào lớp →</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
