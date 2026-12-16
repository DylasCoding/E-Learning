import { ClassCover } from '@/features/classes/components/ClassCover';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useClass } from '@/features/classes/services';
import { Page, Result } from '@/components/layout/Resource';
import { APP_CONFIG } from '@/constants/config';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ROUTES } from '@/constants/routes';
import { useToastStore } from '@/store';

const CLASS_COVER = require('../../../../assets/figma/lecturer-class-cover.png');
const BACK_ICON = require('@/assets/figma/class-back.svg');
const MORE_ICON = require('../../../../assets/figma/icon-more-vertical.svg');
const CHECK_SUCCESS_ICON = require('@/assets/figma/class-created.svg');
const QR_CODE_SVG = require('../../../../assets/figma/qr-code.svg');

export default function LecturerCreateClassSuccessScreen() {
  const { id, name, code } = useLocalSearchParams<{ id?: string; name?: string; code?: string }>();
  if (APP_CONFIG.useMockApi)
    return <Success id={id ?? 'cls-ux01'} className={name ?? 'Thiết kế giao diện UX01'} classCode={code ?? 'K7M2QX'} demo />;
  return <SavedClass id={id ?? ''} />;
}

function SavedClass({ id }: { id: string }) {
  const course = useClass(id);
  if (!id || !course.data) return <Page title="Lớp học đã sẵn sàng">
    {id ? <Result query={course}>{() => null}</Result> : <Text>Không tìm thấy lớp.</Text>}
  </Page>;
  return <Success id={id} coverId={course.data.coverId} className={course.data.name} classCode={course.data.code} />;
}

function Success({ id, className, classCode, coverId, demo }: {
  id: string; className: string; classCode: string; demo?: boolean; coverId?: string | null;
}) {
  const showPreset = useToastStore((s) => s.showPreset);
  const showToast = useToastStore((s) => s.show);
  const joinLink = demo ? `nethoc.vn/join/${classCode}` : Linking.createURL('class/join', {
    queryParams: { code: classCode },
  });
  const copy = async () => {
    if (demo) return showPreset('copy');
    try {
      if (!(await Clipboard.setStringAsync(classCode))) throw new Error();
      showPreset('copy');
    } catch {
      showToast('Không thể sao chép mã lớp.', 'error');
    }
  };
  const share = async () => {
    if (demo) return showPreset('share');
    const message = `Mã lớp Nét Học: ${classCode}\n${joinLink}`;
    try {
      if (Platform.OS !== 'web') await Share.share({ message });
      else if (navigator.share) await navigator.share({ text: message });
      else if (await Clipboard.setStringAsync(message)) showPreset('copy');
      else throw new Error();
    } catch {
      showToast('Không thể chia sẻ. Bạn có thể sao chép mã lớp.', 'error');
    }
  };

  return (
    <ScreenContainer className="flex-1 bg-white" bottomSafeArea>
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
        contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Success row */}
        <View className="flex-row items-center gap-3">
          <Image source={CHECK_SUCCESS_ICON} style={{ width: 32, height: 32 }} contentFit="contain" />
          <Text className="flex-1 text-[24px] leading-[34px] font-bold text-[#0f172a]">
            Tạo lớp thành công
          </Text>
        </View>

        {/* Class Cover Hero */}
        <View className="h-[172px] rounded-[20px] overflow-hidden bg-[#dbeafe] relative">
          <ClassCover coverId={coverId}
            source={CLASS_COVER}
            style={{ width: '100%', height: '100%', position: 'absolute' }}
            contentFit="cover"
          />
          <View className="bg-[#dbeafe] w-[184px] h-full pl-5 pr-3 pt-6 justify-between rounded-r-[20px]">
            <View className="self-start bg-[#7dd3fc] px-3 py-1.5 rounded-full">
              <Text className="text-[12px] font-bold text-[#0f172a]">Lớp học mới</Text>
            </View>
            <Text
              className="text-[24px] font-bold text-[#0f172a] leading-[34px]"
              numberOfLines={3}
            >
              {className}
            </Text>
          </View>
        </View>

        <Text className="font-sans text-[14px] text-[#475569] leading-[20px]">
          Gửi mã lớp hoặc liên kết bên dưới để mời sinh viên tham gia.
        </Text>

        {/* QR Invitation Card */}
        <View className="bg-white border border-[#e2e8f0] rounded-[20px] min-h-[215px] p-4 items-center justify-center gap-2">
          {demo ? <Image source={QR_CODE_SVG} style={{ width: 116, height: 116 }} contentFit="contain" /> : <QRCode value={classCode} size={116} />}
          <Text accessibilityLabel="Mã lớp" className="text-[24px] leading-[34px] font-bold text-[#2563eb] tracking-[1px]">
            {classCode}
          </Text>
          <Text className="font-sans text-[12px] text-[#2563eb]">{joinLink}</Text>
        </View>

        {/* Row 1: Sao chép | Chia sẻ */}
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => void copy()}
            className="flex-1 h-[52px] rounded-[12px] bg-[#2563eb] items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-white">Sao chép</Text>
          </Pressable>
          <Pressable
            onPress={() => void share()}
            className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Chia sẻ</Text>
          </Pressable>
        </View>

        {/* Row 2: Zalo | Messenger */}
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => void share()}
            className="flex-1 h-[52px] rounded-[12px] border border-[#2563eb] bg-white items-center justify-center"
          >
            <Text className="text-[14px] font-semibold text-[#2563eb]">Zalo</Text>
          </Pressable>
          <Pressable
            onPress={() => void share()}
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
              params: { id },
            })
          }
          className="h-[52px] rounded-full border border-[#2563eb] bg-white items-center justify-center"
        >
          <Text className="text-[14px] font-semibold text-[#2563eb]">Vào lớp →</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}
