import { NetworkStateType, useNetworkState } from 'expo-network';
import { router } from 'expo-router';
import { Paths, File } from 'expo-file-system';
import { ScreenContainer } from '@/components/layout';
import { ROUTES } from '@/constants/routes';
import { ClassHeader, EmptyClassCard, StudentClassTabs } from './StudentBoard';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Badge, Button, Card } from '@/components/ui';
import { LocalFile } from '@/components/ui/Attachments';
import { Heading, Result } from '@/components/layout/Resource';
import { useAuthStore } from '@/store/useAuthStore';
import { downloads, forget, queueCompletion, useTransfers } from '@/services/storage/lessons';

export function Offline({ cachedId }: { cachedId?: string }) {
  const user = useAuthStore((s) => s.user);
  const id = cachedId ?? user?.id;
  const network = useNetworkState();
  const transfers = useTransfers().filter((t) => t.owner === id);
  const query = useQuery({
    queryKey: ['downloads', id],
    enabled: !!id,
    queryFn: () => downloads(id!, !!user, () => useAuthStore.getState().user?.id),
    staleTime: 0,
  });
  const complete = useMutation({
    mutationFn: async (entry: Parameters<typeof queueCompletion>[0]) => queueCompletion(entry),
    onSuccess: () => query.refetch(),
  });
  const bytes = query.data?.reduce((n, item) => n + (new File(item.uri).size || 0), 0) ?? 0;
  const available = Platform.OS === 'web' ? 0 : Paths.availableDiskSpace;
  const low = Platform.OS !== 'web' && available < 1048576;
  const percent = bytes ? Math.round((100 * bytes) / (available + bytes)) : 0;
  return (
    <ScreenContainer>
      {cachedId ? (
        <Heading>Bài học ngoại tuyến</Heading>
      ) : (
        <ClassHeader title="Bài học đã tải" options={() => void query.refetch()} />
      )}
      <ScrollView
        contentContainerStyle={{
          paddingTop: 16,
          paddingHorizontal: 20,
          gap: 20,
          paddingBottom: 40,
        }}
      >
        <Text className="text-[26px] font-semibold leading-[38px] text-ink-primary">
          {transfers.length ? 'Chuẩn bị để học offline.' : 'Học mọi lúc, mọi nơi.'}
        </Text>
        {network.isConnected === false ? (
          <Badge label="Đang ngoại tuyến" tone="primary" />
        ) : network.type === NetworkStateType.WIFI ? (
          <Badge label="Đang kết nối Wi-Fi" tone="primary" />
        ) : null}
        {low && (
          <View className="gap-2 rounded-[20px] bg-danger-soft p-4">
            <Text className="font-semibold text-danger">Bộ nhớ thiết bị gần đầy</Text>
            <Text className="text-ink-secondary">
              Hãy xóa bớt các bài học đã hoàn thành để giải phóng dung lượng cho bài mới.
            </Text>
          </View>
        )}
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] leading-[17px] text-ink-secondary">
              Đã dùng {Math.ceil(bytes / 1048576)} MB
              {available ? ' · Còn trống ' + (available / 1073741824).toFixed(1) + ' GB' : ''}
            </Text>
            <Text className="text-[12px] font-semibold text-primary">{percent}%</Text>
          </View>
          <View className="h-[6px] overflow-hidden rounded-full bg-border">
            <View className="h-full bg-primary" style={{ width: `${percent}%` }} />
          </View>
        </View>
        {!!transfers.length && <Heading>Đang tải xuống · {transfers.length}</Heading>}
        {transfers.map((t) => {
          const loaded = Math.min(100, Math.floor((100 * t.bytes) / t.size));
          return (
            <View key={t.id} className="gap-3 rounded-[20px] bg-primary-soft p-4">
              <View className="flex-row items-center gap-3">
                <Text className="flex-1 text-[14px] font-semibold text-ink-primary">{t.title}</Text>
                <Button
                  variant="ghost"
                  size="sm"
                  label="Hủy"
                  onPress={() => t.controller.abort()}
                />
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[12px] text-ink-secondary">
                  {(t.bytes / 1048576).toFixed(1)} / {(t.size / 1048576).toFixed(1)} MB
                </Text>
                <Text className="text-[12px] font-semibold text-primary">{loaded}%</Text>
              </View>
              <View className="h-[6px] overflow-hidden rounded-full bg-white">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: (loaded + '%') as `${number}%` }}
                />
              </View>
              <Text className="text-[12px] text-ink-secondary">
                Chỉ xem ngoại tuyến sau khi tải hoàn tất.
              </Text>
            </View>
          );
        })}
        {query.data?.length === 0 && !query.error ? (
          transfers.length ? null : cachedId ? (
            <Text>Chưa có tệp được tải trên thiết bị này</Text>
          ) : (
            <EmptyClassCard
              title="Chưa có bài học đã tải"
              body={
                Platform.OS === 'web'
                  ? 'Chọn bài học để tải tài liệu về máy. Học ngoại tuyến trong ứng dụng dành cho điện thoại.'
                  : 'Khi có mạng, mở bài học và chọn tải xuống để xem lại ngay cả khi ngoại tuyến.'
              }
              action="Chọn bài học để tải"
              open={() => router.push(ROUTES.STUDENT_LESSONS.LIST)}
            />
          )
        ) : (
          <Result query={query}>
            {(rows) =>
              rows.map((entry) => (
                <Card key={entry.uri} className="gap-2">
                  <Heading>{entry.title}</Heading>
                  {entry.content ? (
                    <>
                      <Text>{entry.content}</Text>
                      <Button
                        label={
                          entry.pending
                            ? cachedId
                              ? 'Đợi đồng bộ'
                              : 'Đợi đồng bộ · Thử lại'
                            : entry.completed
                              ? 'Đã học'
                              : 'Đánh dấu đã học'
                        }
                        disabled={entry.completed || (!!cachedId && entry.pending)}
                        loading={complete.isPending}
                        onPress={() => complete.mutate(entry)}
                      />
                      {complete.isError && <Text>Không thể lưu tiến độ.</Text>}
                    </>
                  ) : (
                    <LocalFile mime={entry.mime} uri={entry.uri} />
                  )}
                  <Button
                    variant="ghost"
                    label="Xóa bản tải"
                    onPress={() => {
                      forget(entry);
                      void query.refetch();
                    }}
                  />
                </Card>
              ))
            }
          </Result>
        )}
      </ScrollView>
      {!cachedId && <StudentClassTabs />}
    </ScreenContainer>
  );
}
