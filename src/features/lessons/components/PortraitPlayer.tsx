import { LessonCaptions } from './LessonCaptions';
import { useEvent, useEventListener } from 'expo';
import { useIsFocused } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { CircleAlert, Pause, Play } from 'lucide-react-native';
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { Badge, Button } from '@/components/ui';
import type { Meta } from '@/components/ui/Attachments';
import { go } from '@/components/layout/Resource';
import { ROUTES } from '@/constants/routes';
import { apiClient } from '@/services/api/client';
import { useResource } from '@/services/api/resources';
import { changeSpeed, useLessonMedia } from '../useLessonMedia';

function clock(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

type Preview = { chapter: string; toggle: React.RefObject<(() => void) | null> };
type Position = React.RefObject<number | undefined>;
export function PortraitPlayer({
  preview,
  id,
  resume,
  position,
  onDuration,
}: {
  id: string;
  resume: number;
  position: Position;
  onDuration: (duration: number) => void;
  preview?: Preview;
}) {
  const list = useResource<Meta[]>('/files/lesson/' + id + '/list');
  const file = list.data?.find((item) => item.mime === 'video/mp4');
  const { media, error, retry } = useLessonMedia(file?.id);
  const failed = !!list.error || !!(list.data && !file) || error;
  const reload = () => {
    retry();
    void list.refetch();
  };
  if (!media || failed) return <MediaState failed={failed} retry={reload} />;
  return (
    <Player
      preview={preview}
      captionId={file?.captionName ? file.id : undefined}
      key={media.uri}
      id={id}
      position={position}
      onDuration={onDuration}
      media={media}
      resume={resume}
      retry={reload}
    />
  );
}

function MediaState({ failed, retry }: { failed: boolean; retry: () => void }) {
  return (
    <>
      <View className="aspect-video items-center justify-center bg-[#0f172a]">
        {failed ? <CircleAlert color="white" size={26} /> : <ActivityIndicator color="white" />}
        <Text className="absolute bottom-10 left-4 text-[13px] text-white">
          {failed ? 'Không thể phát video' : 'Đang tải video...'}
        </Text>
      </View>
      <Badge label={failed ? 'Lỗi phát video' : 'Đang tải'} tone={failed ? 'danger' : 'primary'} />
      {failed && (
        <View className="gap-3 rounded-[20px] bg-surface p-4">
          <Text className="text-[14px] font-semibold text-ink-primary">Không thể tải video</Text>
          <Text className="text-[14px] leading-5 text-ink-secondary">
            Kết nối bị gián đoạn. Kiểm tra mạng rồi thử lại. Ghi chú của bạn vẫn được lưu.
          </Text>
          <Button label="Thử phát lại" onPress={retry} />
        </View>
      )}
    </>
  );
}

function Player({
  preview,
  captionId,
  media,
  position: currentRef,
  onDuration,
  id,
  resume,
  retry,
}: {
  position: Position;
  onDuration: (duration: number) => void;
  preview?: Preview;
  captionId?: string;
  media: { uri: string; token: string | null };
  id: string;
  resume: number;
  retry: () => void;
}) {
  const player = useVideoPlayer(
    Platform.OS === 'web'
      ? media.uri
      : { uri: media.uri, headers: { Authorization: 'Bearer ' + media.token } },
    (v) => {
      v.timeUpdateEventInterval = 0.25;
    },
  );
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: false });
  const rate = useEvent(player, 'playbackRateChange')?.playbackRate ?? player.playbackRate;
  const position = useEvent(player, 'timeUpdate');
  const elapsed = isPlaying ? (position?.currentTime ?? player.currentTime) : player.currentTime;
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  useEffect(() => {
    if (duration && Number.isFinite(elapsed)) currentRef.current = Math.floor(elapsed);
  }, [currentRef, duration, elapsed]);
  const restored = useRef(false);
  const width = useRef(0);
  const [ended, setEnded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const save = useCallback(() => {
    if (preview) return;
    const seconds = Math.floor(player.currentTime);
    if (!Number.isFinite(seconds) || seconds < 0) return;
    void apiClient
      .post('/lessons/' + id + '/progress', { seconds })
      .then(() => setSaveError(false))
      .catch(() => setSaveError(true));
  }, [player, id, preview]);
  useEventListener(player, 'playToEnd', () => {
    setEnded(true);
    save();
  });
  useEffect(() => {
    if (!duration || restored.current) return;
    restored.current = true;
    onDuration(duration);
    if (resume > 0 && resume < duration) player.seekBy(resume);
  }, [player, duration, resume, onDuration]);
  useEffect(() => {
    if (!isPlaying || preview) return;
    const interval = setInterval(save, 15000);
    return () => clearInterval(interval);
  }, [isPlaying, save, preview]);
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused && isPlaying) {
      player.pause();
      save();
    }
  }, [focused, isPlaying, player, save]);
  const toggle = useCallback(() => {
    if (isPlaying) {
      player.pause();
      save();
    } else if (ended) {
      setEnded(false);
      player.replay();
    } else player.play();
  }, [isPlaying, player, save, ended]);
  useImperativeHandle(preview?.toggle, () => toggle, [toggle]);
  if (status === 'error') return <MediaState failed retry={retry} />;
  const resolution = player.videoTrack?.size.height;
  return (
    <>
      <View
        className={
          preview
            ? 'h-[180px] overflow-hidden bg-black'
            : 'aspect-video overflow-hidden bg-[#0f172a]'
        }
      >
        <VideoView
          player={player}
          style={{ width: '100%', height: '100%' }}
          playsInline
          nativeControls={false}
          contentFit={preview ? 'cover' : 'contain'}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Tạm dừng video' : 'Phát video'}
          onPress={toggle}
          className="absolute inset-0 items-center justify-center bg-black/35"
        >
          {!duration ? (
            <ActivityIndicator color="white" />
          ) : (
            !isPlaying && <Play color="white" size={36} />
          )}
          <Text className="absolute bottom-10 left-4 text-[13px] text-white">
            {clock(elapsed)} / {clock(duration)}
          </Text>
        </Pressable>
        {captionId && <LessonCaptions id={captionId} seconds={elapsed} bottom={62} />}
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Tua video"
          accessibilityValue={{ min: 0, max: Math.ceil(duration), now: Math.floor(elapsed) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) =>
            player.seekBy(e.nativeEvent.actionName === 'increment' ? 10 : -10)
          }
          onPress={(e) => {
            // React Native Web forwards the browser click instead of a responder event.
            const event = e.nativeEvent;
            const x =
              'offsetX' in event && typeof event.offsetX === 'number'
                ? event.offsetX
                : event.locationX;
            if (Number.isFinite(x) && width.current && duration) {
              setEnded(false);
              player.seekBy(
                Math.max(0, Math.min(1, x / width.current)) * duration - player.currentTime,
              );
            }
          }}
          onLayout={(e) => {
            width.current = e.nativeEvent.layout.width;
          }}
          className="absolute bottom-2 left-0 right-0 h-8 justify-center"
        >
          <View pointerEvents="none" className="h-0.5 bg-white/60">
            <View
              className="h-0.5 bg-primary"
              style={{
                width: ((duration ? Math.min(100, (100 * elapsed) / duration) : 0) +
                  '%') as `${number}%`,
              }}
            >
              <View className="absolute -right-2 -top-[7px] h-4 w-4 rounded-full border-4 border-white bg-primary" />
            </View>
          </View>
        </Pressable>
      </View>
      {preview ? (
        <View className="flex-row items-center px-5 pt-3.5 gap-3">
          <Text className="flex-1 text-[12px] leading-[17px] uppercase font-semibold text-primary">
            {preview.chapter}
          </Text>
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Tốc độ phát"
            onPress={() => changeSpeed(player)}
          >
            <Text className="text-[12px] leading-[17px] font-semibold text-ink-secondary">
              {rate}×
            </Text>
          </Pressable>
        </View>
      ) : (
        <View className="min-h-[25px] flex-row items-center justify-between">
          <Badge label={isPlaying ? 'Đang phát' : 'Tạm dừng'} tone="primary" />
          {isPlaying && (
            <Pressable hitSlop={10} onPress={toggle} className="flex-row items-center gap-1">
              <Pause color="#2563eb" size={14} />
              <Text className="text-[12px] text-primary">Tạm dừng</Text>
            </Pressable>
          )}
          <View className="flex-row gap-2">
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Tốc độ phát"
              onPress={() => changeSpeed(player)}
            >
              <Text className="text-[12px] text-primary">{rate}×</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toàn màn hình"
              hitSlop={8}
              onPress={() =>
                go(ROUTES.STUDENT_LESSONS.VIDEO_LANDSCAPE, id, {
                  at: String(Math.floor(player.currentTime)),
                })
              }
            >
              <Text className="text-[12px] text-primary">
                {resolution ? '· ' + resolution + 'p ' : ''}↗
              </Text>
            </Pressable>
          </View>
        </View>
      )}
      {saveError && (
        <Button variant="ghost" label="Chưa lưu được tiến độ · Thử lại" onPress={save} />
      )}
    </>
  );
}
