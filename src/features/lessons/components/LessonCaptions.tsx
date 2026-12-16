import { Pressable, Text, View } from 'react-native';
import { useResource } from '@/services/api/resources';

type Cue = { start: number; end: number; text: string };

export function LessonCaptions({
  id,
  seconds,
  bottom,
}: {
  id: string;
  seconds: number;
  bottom: number;
}) {
  const track = useResource<Cue[]>('/files/' + id + '/captions');
  if (track.error)
    return (
      <Pressable
        hitSlop={8}
        onPress={() => track.refetch()}
        style={{ bottom }}
        className="absolute self-center bg-black/75 px-2 py-1"
      >
        <Text className="text-white">Không tải được phụ đề · Thử lại</Text>
      </Pressable>
    );
  const cue = track.data?.find((row) => row.start <= seconds && seconds < row.end);
  return cue ? (
    <View
      pointerEvents="none"
      style={{ bottom }}
      className="absolute self-center max-w-[90%] rounded bg-black/75 px-2 py-1"
    >
      <Text className="text-center font-sans text-[14px] leading-5 text-white">{cue.text}</Text>
    </View>
  ) : null;
}
