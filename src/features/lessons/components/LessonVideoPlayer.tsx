import { useEvent } from 'expo';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { Maximize2, Pause, Play } from 'lucide-react-native';
import { useRef } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/ui';
import { NetHocColors } from '@/constants/theme';

const RATES = [1, 1.25, 1.5, 2] as const;

// The player is a native object configured through its properties.
const setRate = (player: VideoPlayer, rate: number) => {
  player.playbackRate = rate;
};

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Plays a lesson video from a local file (or blob URL on web) with the platform's native
 * controls, plus the Figma control bar: status, play/pause, speed and fullscreen.
 */
export function LessonVideoPlayer({ uri }: { uri: string }) {
  const view = useRef<VideoView>(null);
  const player = useVideoPlayer(uri, (p) => {
    p.timeUpdateEventInterval = 1;
    p.play();
  });

  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const time = useEvent(player, 'timeUpdate', {
    currentTime: player.currentTime,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });
  const { playbackRate } = useEvent(player, 'playbackRateChange', {
    playbackRate: player.playbackRate,
    oldPlaybackRate: player.playbackRate,
  });

  const label =
    status === 'error'
      ? 'Lỗi'
      : status === 'loading'
        ? 'Đang tải'
        : isPlaying
          ? 'Đang phát'
          : 'Tạm dừng';

  return (
    <View className="gap-4">
      <View className="px-5">
        <View className="h-[210px] w-full overflow-hidden rounded-[8px] bg-[#0f172a]">
          <VideoView
            ref={view}
            player={player}
            style={{ width: '100%', height: '100%' }}
            contentFit="contain"
            nativeControls
            allowsPictureInPicture
          />
          {status === 'loading' ? (
            <View className="absolute inset-0 items-center justify-center">
              <ActivityIndicator size="large" color={NetHocColors.white} />
            </View>
          ) : null}
        </View>
      </View>

      {/* Playback Control Bar matching Figma F024 */}
      <View className="flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
          <Badge label={label} tone={status === 'error' ? 'danger' : 'primary'} />
          <Text className="text-[12px] font-medium text-ink-secondary">
            {clock(time.currentTime)} / {clock(player.duration)}
          </Text>
        </View>

        <Pressable
          onPress={() => (isPlaying ? player.pause() : player.play())}
          disabled={status !== 'readyToPlay'}
          className="flex-row items-center gap-1.5">
          {isPlaying ? (
            <Pause size={15} color={NetHocColors.primary} />
          ) : (
            <Play size={15} color={NetHocColors.primary} />
          )}
          <Text className="text-[13px] font-semibold text-primary">
            {isPlaying ? 'Tạm dừng' : 'Tiếp tục'}
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => {
              const i = RATES.indexOf(playbackRate as (typeof RATES)[number]);
              setRate(player, RATES[(i + 1) % RATES.length]);
            }}
            hitSlop={6}>
            <Text className="text-[13px] font-semibold text-primary">{playbackRate}×</Text>
          </Pressable>
          <Pressable
            onPress={() => view.current?.enterFullscreen()}
            hitSlop={6}
            accessibilityLabel="Toàn màn hình">
            <Maximize2 size={16} color={NetHocColors.primary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
