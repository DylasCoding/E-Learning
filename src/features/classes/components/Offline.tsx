import { Text } from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button, Card } from '@/components/ui';
import { LocalFile } from '@/components/ui/Attachments';
import { Page, Heading, Result } from '@/components/layout/Resource';
import { useAuthStore } from '@/store/useAuthStore';
import { downloads, forget, queueCompletion } from '@/services/storage/lessons';

export function Offline({ cachedId }: { cachedId?: string }) {
  const user = useAuthStore((s) => s.user);
  const id = cachedId ?? user?.id;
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
  return (
    <Page title="Bài học ngoại tuyến" tab={!!cachedId}>
      <Result query={query} empty="Chưa có tệp được tải trên thiết bị này">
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
    </Page>
  );
}
