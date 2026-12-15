import type { VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { ticket } from '@/components/ui/Attachments';
import { useAuthStore } from '@/store/useAuthStore';

// A media URL belongs to the active account and is revoked when its view is released.
export function useLessonMedia(fileId?: string) {
  const owner = useAuthStore((s) => s.user?.id);
  const [media, setMedia] = useState<{
    id: string;
    owner: string;
    uri: string;
    token: string | null;
  }>();
  const [error, setError] = useState(false);
  const [attempt, reload] = useState(0);
  useEffect(() => {
    if (!fileId || !owner) return;
    const cancel = new AbortController();
    let objectUrl: string | undefined;
    void (async () => {
      const url = await ticket(fileId);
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
      if (!cancel.signal.aborted) setMedia({ id: fileId, owner, uri: objectUrl ?? url, token });
    })().catch(() => {
      if (!cancel.signal.aborted) setError(true);
    });
    return () => {
      cancel.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attempt, owner, fileId]);
  const retry = () => {
    setError(false);
    setMedia(undefined);
    reload((n) => n + 1);
  };
  return {
    media: media && media.owner === owner && media.id === fileId ? media : undefined,
    error,
    retry,
  };
}

export function changeSpeed(player: VideoPlayer) {
  const speeds = [1, 1.25, 1.5, 2, 0.75];
  player.playbackRate = speeds[(speeds.indexOf(player.playbackRate) + 1) % speeds.length];
}
