import { useEvent, useEventListener } from 'expo';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { apiClient } from '@/services/api/client';
import { ticket, type Meta } from '@/components/ui/Attachments';
import { useResource } from '@/services/api/resources';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui';
import { APP_CONFIG } from '@/constants/config';
import { ArrowLeft, LockKeyhole, UnlockKeyhole, Minimize, Minimize2, Pause, Play, RotateCcw, RotateCw } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetHocColors } from '@/constants/theme';

/**
 * F025 — Video player – ngang (Hiện điều khiển · Ẩn điều khiển tự động · Chạm để hiện)
 */
export default function VideoLandscapeScreen() {
  return APP_CONFIG.useMockApi ? <DemoScreen /> : <LandscapeMedia />;
}
function DemoScreen() {
  const [controlsVisible, setControlsVisible] = useState(true);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!controlsVisible) return;
    const timer = setTimeout(() => setControlsVisible(false), 3200);
    return () => clearTimeout(timer);
  }, [controlsVisible]);

  return (
    <Pressable
      onPress={() => setControlsVisible((v) => !v)}
      className="flex-1 bg-[#020617]">
      <SafeAreaView className="flex-1">
        <View className="flex-1 justify-between px-6 py-4">
        {controlsVisible ? (
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-[15px] font-bold text-white">
                Bài 02: Thiết kế Component & Variants
              </Text>
              <Text className="text-[12px] text-slate-300">Chế độ toàn màn hình (F025)</Text>
            </View>
            <Pressable
              onPress={() => router.back()}
              className="flex-row items-center gap-1.5 rounded-[10px] bg-white/15 px-3 py-2">
              <Minimize2 size={16} color={NetHocColors.white} />
              <Text className="text-[12px] font-semibold text-white">Thu nhỏ</Text>
            </Pressable>
          </View>
        ) : (
          <View />
        )}

        <View className="items-center justify-center">
          {controlsVisible ? (
            <View className="flex-row items-center gap-8">
              <Pressable className="h-12 w-12 items-center justify-center rounded-full bg-white/15">
                <RotateCcw size={22} color={NetHocColors.white} />
              </Pressable>
              <Pressable
                onPress={() => setPlaying((p) => !p)}
                className="h-16 w-16 items-center justify-center rounded-full bg-primary">
                {playing ? (
                  <Pause size={30} color={NetHocColors.white} />
                ) : (
                  <Play size={30} color={NetHocColors.white} />
                )}
              </Pressable>
              <Pressable className="h-12 w-12 items-center justify-center rounded-full bg-white/15">
                <RotateCw size={22} color={NetHocColors.white} />
              </Pressable>
            </View>
          ) : (
            <Text className="rounded-full bg-black/50 px-4 py-1.5 text-[12px] text-white/75">
              Đang phát toàn màn hình · Chạm để hiện điều khiển
            </Text>
          )}
        </View>

        {controlsVisible ? (
          <View className="gap-2">
            <View className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <View className="h-full w-2/5 rounded-full bg-primary" />
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[12px] font-semibold text-white">01:40 / 09:00</Text>
              <Text className="text-[12px] text-slate-300">Phụ đề: Tiếng Việt · 1.0x</Text>
            </View>
          </View>
        ) : (
          <View />
        )}
        </View>
      </SafeAreaView>
    </Pressable>
  );
}

function LandscapeMedia() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const lesson = useResource<{ title: string; progress: { seconds: number }[] }>('/lessons/' + id, !!id);
  const files = useResource<Meta[]>('/files/lesson/' + id + '/list', !!id);
  const videoId = files.data?.find((file) => file.mime === 'video/mp4')?.id;
  const owner = useAuthStore((s) => s.user?.id);
  const [media, setMedia] = useState<{ id: string; uri: string; token: string | null }>();
  const [error, setError] = useState(false);
  const [attempt, reload] = useState(0);
  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    let previous: ScreenOrientation.OrientationLock | undefined;
    void ScreenOrientation.getOrientationLockAsync().then(async (lock) => {
      if (!active) return;
      previous = lock;
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      if (!active) await ScreenOrientation.lockAsync(lock);
    }).catch(() => {});
    return () => {
      active = false;
      if (previous !== undefined) void ScreenOrientation.lockAsync(previous).catch(() => {});
    };
  }, []));
  useEffect(() => {
    if (!videoId || !owner) return;
    const cancel = new AbortController();
    let objectUrl: string | undefined;
    void (async () => {
      const url = await ticket(videoId);
      const session = useAuthStore.getState();
      if (!session.accessToken || session.user?.id !== owner || cancel.signal.aborted) return;
      const token = session.accessToken;
      if (Platform.OS === 'web') {
        const response = await fetch(url, {
          headers: { Authorization: 'Bearer ' + token },
          signal: cancel.signal,
        });
        if (!response.ok) throw Error();
        objectUrl = URL.createObjectURL(await response.blob());
        if (cancel.signal.aborted || useAuthStore.getState().user?.id !== owner) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
      }
      if (!cancel.signal.aborted) setMedia({ id: videoId, uri: objectUrl ?? url, token });
    })().catch(() => {
      if (!cancel.signal.aborted) setError(true);
    });
    return () => {
      cancel.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attempt, owner, videoId]);
  const retry = () => {
    setError(false);
    setMedia(undefined);
    reload((n) => n + 1);
    if (lesson.error) void lesson.refetch();
    if (files.error) void files.refetch();
  };
  const close = () => router.canGoBack() ? router.back() : router.replace('/lessons');
  if (media && media.id === videoId && lesson.data && id) return (
    <LandscapePlayer
      key={media.uri}
      media={media}
      title={lesson.data.title}
      resume={lesson.data.progress[0]?.seconds ?? 0}
      lessonId={id}
      close={close}
      retry={retry}
    />
  );
  return (
    <SafeAreaView className="flex-1 justify-center gap-4 bg-[#020617] p-6">
      <Text className="text-center text-[15px] text-white">
        {error || lesson.error || files.error ? 'Không thể phát video'
          : files.data && !videoId ? 'Bài học chưa có video' : 'Đang tải video…'}
      </Text>
      {(error || lesson.error || files.error) && <Button label="Thử lại" onPress={retry} />}
      <Button label="Thu nhỏ" variant="secondary" onPress={close} />
    </SafeAreaView>
  );
}

function changeSpeed(player: VideoPlayer) {
  const speeds = [1, 1.25, 1.5, 2, 0.75];
  player.playbackRate = speeds[(speeds.indexOf(player.playbackRate) + 1) % speeds.length];
}

function changeSubtitles(player: VideoPlayer) {
  const tracks = player.availableSubtitleTracks;
  const current = player.subtitleTrack;
  const index = current ? tracks.findIndex((track) => track.label === current.label) : -1;
  player.subtitleTrack = tracks[index + 1] ?? null;
}

function LandscapePlayer({ media, title, resume, lessonId, close, retry }: {
  media: { uri: string; token: string | null };
  title: string;
  resume: number;
  lessonId: string;
  close: () => void;
  retry: () => void;
}) {
  const player = useVideoPlayer(Platform.OS === 'web' ? media.uri
    : { uri: media.uri, headers: { Authorization: 'Bearer ' + media.token } },
    (v) => { v.timeUpdateEventInterval = 0.5; },
  );
  const position = useEvent(player, 'timeUpdate');
  const currentTime = position?.currentTime ?? 0;
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: false });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const [controlsVisible, setControls] = useState(true);
  const [ended, setEnded] = useState(false);
  const [locked, setLocked] = useState(false);
  const speed = useEvent(player, 'playbackRateChange')?.playbackRate ?? player.playbackRate;
  const captions = useEvent(player, 'subtitleTrackChange');
  const selected = captions ? captions.subtitleTrack : player.subtitleTrack;
  const resolution = player.videoTrack?.size.height;
  const percent = duration > 0 ? Math.min(100, 100 * currentTime / duration) : 0;
  const restored = useRef(false);
  // The native player can change status at the end of a clip.
  const finished = ended || (duration > 0 && Math.max(player.currentTime, currentTime) >= duration - 0.08);
  const ready = status !== 'error' && (status === 'readyToPlay' || finished || duration > 0);
  useEventListener(player, 'playToEnd', () => {
    setEnded(true);
    setControls(true);
  });
  useEffect(() => {
    if (ready && duration > 0 && !restored.current) {
      restored.current = true;
      if (resume > 0 && resume < duration) player.seekBy(resume);
    }
  }, [duration, player, ready, resume]);
  useEffect(() => {
    if (!controlsVisible || !isPlaying || locked) return;
    const hide = setTimeout(() => setControls(false), 3200);
    return () => clearTimeout(hide);
  }, [controlsVisible, isPlaying, locked]);
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      void apiClient.post('/lessons/' + lessonId + '/progress', {
        seconds: Math.floor(player.currentTime),
      }).catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [player, isPlaying, lessonId]);
  const stamp = (seconds: number) =>
    [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((v) => String(v).padStart(2, '0')).join(':');
  const seek = (delta: number) => {
    if (!ready) return;
    setEnded(false);
    player.seekBy(Math.min(duration, Math.max(0, player.currentTime + delta)) - player.currentTime);
  };
  const togglePlayback = () => {
    if (isPlaying) {
      player.pause();
      return;
    }
    if (finished) {
      setEnded(false);
      player.replay();
      return;
    }
    player.play();
  };
  return (
    <View className="flex-1 bg-[#020617]">
      <VideoView
        player={player}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        nativeControls={false}
        contentFit="contain"
        playsInline
      />
      <Pressable
        accessibilityLabel="Hiện hoặc ẩn điều khiển"
        style={[StyleSheet.absoluteFill, controlsVisible && { backgroundColor: 'rgba(0,0,0,0.24)' }]}
        onPress={() => setControls((shown) => !shown)}
      />
      {(controlsVisible || !ready) && (
        <SafeAreaView
          pointerEvents="box-none"
          style={{ flex: 1, justifyContent: 'space-between', paddingTop: 20, paddingBottom: 22 }}
        >
          <View className="flex-row items-center gap-[16px] px-[32px]">
            {!locked && <Pressable accessibilityLabel="Quay lại" hitSlop={12} onPress={close}>
              <ArrowLeft size={22} color="white" />
            </Pressable>}
            <Text className="flex-1 text-[16px] font-semibold text-white" numberOfLines={1}>{title}</Text>
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setLocked(!locked)}
              className="flex-row items-center gap-[16px]">
              <Text className="text-[12px] text-white">{locked ? 'Mở khóa' : 'Khóa màn hình'}</Text>
              {locked ? <UnlockKeyhole size={20} color="white" /> : <LockKeyhole size={20} color="white" />}
            </Pressable>
          </View>
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}>
            {status === 'error' ? <Button label="Không thể phát video · Thử lại" onPress={retry} /> : !ready
              ? <Text className="text-white">Đang tải video…</Text> : !locked && (
              <View className="w-[324px] max-w-[92%] flex-row items-center justify-between">
                <Pressable accessibilityRole="button" accessibilityLabel="Lùi 10 giây" hitSlop={8}
                  onPress={() => seek(-10)} className="flex-row items-center gap-2">
                  <RotateCcw size={22} color="white" />
                  <Text className="text-[24px] font-semibold text-white">10s</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Tạm dừng' : 'Phát video'}
                  hitSlop={12} onPress={togglePlayback}>
                  {isPlaying ? <Pause size={32} color="white" /> : <Play size={32} color="white" />}
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Tiến 10 giây" hitSlop={8}
                  onPress={() => seek(10)} className="flex-row items-center gap-2">
                  <Text className="text-[24px] font-semibold text-white">10s</Text>
                  <RotateCw size={22} color="white" />
                </Pressable>
              </View>
            )}
          </View>
          {!locked && <View>
            <View className="flex-row items-center justify-between px-[32px]">
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => changeSpeed(player)}>
                <Text className="text-[13px] text-white">Tốc độ {speed}×</Text>
              </Pressable>
              {!!resolution && <Text className="text-[13px] text-white">Chất lượng {resolution}p</Text>}
              <Pressable disabled={!player.availableSubtitleTracks.length} hitSlop={10} onPress={() => changeSubtitles(player)}>
                <Text className="text-[13px] text-white">Phụ đề: {selected?.label || 'Tắt'}</Text>
              </Pressable>
              <Pressable accessibilityLabel="Thu nhỏ" accessibilityRole="button" hitSlop={12} onPress={close}>
                <Minimize size={20} color="white" />
              </Pressable>
            </View>
            <Pressable onPress={close} className="mb-[18px] mt-[10px] self-start pl-[16px]">
              <Text className="text-[13px] text-white">{stamp(currentTime)} / {stamp(duration)}</Text>
            </Pressable>
            <View className="h-[2px] w-full bg-white/70">
              <View className="h-full items-end justify-center bg-primary" style={{ width: `${percent}%` }}>
                <View className="h-[16px] w-[16px] rounded-full border-[4px] border-white bg-primary"
                  style={{ transform: [{ translateX: 8 }] }} />
              </View>
            </View>
          </View>}
        </SafeAreaView>
      )}
    </View>
  );
}
