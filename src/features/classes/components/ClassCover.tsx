import { useQuery } from '@tanstack/react-query';
import { Image, type ImageProps } from 'expo-image';
import { Pressable, Text } from 'react-native';
import { keys } from '@/services/api/query';
import { privateImage } from '@/services/storage/privateImage';
import { useAuthStore } from '@/store/useAuthStore';

export function ClassCover({ coverId, source, ...props }: ImageProps & { coverId?: string | null }) {
  const owner = useAuthStore((s) => s.user?.id);
  const cover = useQuery({
    queryKey: [...keys.account(owner ?? ''), 'cover', coverId],
    enabled: !!owner && !!coverId,
    queryFn: () => privateImage(coverId!, owner),
    staleTime: Infinity,
    gcTime: 30000,
  });
  if (!coverId) return <Image {...props} source={source} />;
  if (cover.isError) return (
    <Pressable onPress={() => void cover.refetch()} className="flex-1 items-center justify-center">
      <Text className="text-primary text-[12px]">Tải lại ảnh bìa</Text>
    </Pressable>
  );
  return <Image {...props} cachePolicy="none" source={cover.data ? { uri: cover.data } : null}
    accessibilityLabel="Ảnh bìa lớp" />;
}
