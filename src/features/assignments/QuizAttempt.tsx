import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Check, Clock, Flag, WifiOff } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ScreenContainer } from '@/components/layout';
import { Result, go } from '@/components/layout/Resource';
import { Badge, Button } from '@/components/ui';
import { ROUTES as R } from '@/constants/routes';
import { NetHocColors as colors } from '@/constants/theme';
import { errorMessage } from '@/services/api/query';
import { useResource, useWrite } from '@/services/api/resources';
import { useToastStore } from '@/store';
import { cn } from '@/utils';
import type { Attempt } from './Assessments';

const routes = R.STUDENT_ASSIGNMENTS;
const list = () => router.replace(R.STUDENT_TABS.ASSIGNMENTS);
function Header({ title, back }: { title: string; back: () => void }) {
  return (
    <View className="h-14 flex-row items-center gap-3 px-5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        hitSlop={10}
        onPress={back}
      >
        <Image
          source={require('@/assets/figma/icon-back.svg')}
          style={{ width: 24, height: 24 }}
          contentFit="contain"
        />
      </Pressable>
      <Text className="flex-1 text-[14px] font-bold text-ink-primary" numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

export function AttemptPage({ mode }: { mode: 'take' | 'result' | 'review' }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useResource<Attempt>(
    '/attempts/' + id,
    !!id,
    mode === 'result' ? 15000 : undefined,
  );
  const attempt = query.data;
  if (!attempt)
    return (
      <ScreenContainer>
        <Header title="Bài kiểm tra" back={list} />
        <Result query={query}>{() => null}</Result>
      </ScreenContainer>
    );
  if (!attempt.finishedAt) return <Take key={id} a={attempt} fetchedAt={query.dataUpdatedAt} />;
  if (mode === 'take') return <Redirect href={{ pathname: routes.QUIZ_RESULT, params: { id } }} />;
  return (
    <ScreenContainer bottomSafeArea>
      {mode === 'review' && attempt.score !== null ? (
        <Review a={attempt} />
      ) : (
        <Summary a={attempt} />
      )}
      {!!query.error && <Button label="Thử lại" variant="soft" onPress={() => query.refetch()} />}
    </ScreenContainer>
  );
}

function Progress({ value, total }: { value: number; total: number }) {
  return (
    <View className="h-[6px] overflow-hidden rounded-full bg-primary-soft">
      <View
        className="h-full bg-primary"
        style={{ width: ((value / total) * 100 + '%') as `${number}%` }}
      />
    </View>
  );
}
function Timer({ sec }: { sec: number }) {
  const low = sec <= 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <View
      className={cn(
        'h-[25px] flex-row items-center gap-1 rounded-full px-3',
        low ? 'bg-danger-soft' : 'bg-primary-soft',
      )}
    >
      <Clock size={11} color={low ? colors.error : colors.primary} />
      <Text className={cn('text-[11px] font-semibold', low ? 'text-danger' : 'text-primary')}>
        {pad(Math.floor(sec / 60))}:{pad(sec % 60)}
      </Text>
    </View>
  );
}

function Take({ a, fetchedAt }: { a: Attempt; fetchedAt: number }) {
  const [index, setIndex] = useState(0);
  const [grid, setGrid] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [flags, setFlags] = useState<number[]>([]);
  const toast = useToastStore((s) => s.show);
  const [answers, setAnswers] = useState(a.answers);
  const [saved, setSaved] = useState(a.answers);
  const [deadline] = useState(() => fetchedAt + Date.parse(a.expiresAt) - Date.parse(a.serverTime));
  const [now, tick] = useState(Date.now);
  const sec = Math.max(0, Math.ceil((deadline - now) / 1000));
  const expired = sec === 0;
  const path = '/attempts/' + a.id;
  const save = useWrite<Attempt>(path, undefined, 'patch');
  const submit = useWrite<Attempt>(path + '/submit');
  const auto = useRef(false);
  const { mutate: finish } = submit;
  const { mutate: persist } = save;
  const pending = answers !== saved;
  const busy = submit.isPending || submit.isSuccess || expired;
  useEffect(() => {
    if (expired) return;
    const timer = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(timer);
  }, [expired]);
  // Send the latest snapshot only after the previous write has settled.
  useEffect(() => {
    if (!pending || save.isPending || save.isError || busy) return;
    const timer = setTimeout(
      () => persist({ answers }, { onSuccess: () => setSaved(answers) }),
      250,
    );
    return () => clearTimeout(timer);
  }, [pending, answers, busy, save.isPending, save.isError, persist]);
  useEffect(() => {
    if (expired && !auto.current && !submit.isPending && !submit.isSuccess) {
      auto.current = true;
      finish({});
    }
  }, [expired, finish, submit.isPending, submit.isSuccess]);
  const total = a.questions.length;
  const count = answers.filter((v) => v.length).length;
  const q = a.questions[index];
  const selected = answers[index];
  const flagged = flags.includes(index);
  function change(value: string[]) {
    setAnswers((old) => old.map((answer, i) => (i === index ? value : answer)));
  }
  const error = submit.error || save.error;
  const retry = () =>
    expired
      ? finish({})
      : save.isError
        ? persist({ answers }, { onSuccess: () => setSaved(answers) })
        : setConfirm(true);
  const questionList = () => setGrid(true);
  const resume = () => setGrid(false);
  const last = index === total - 1;
  const disconnected = save.isError || save.isPaused;
  if (confirm || expired)
    return (
      <ScreenContainer bottomSafeArea>
        <Header title="Nộp bài kiểm tra" back={expired ? list : () => setConfirm(false)} />
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 16,
            gap: 20,
            paddingBottom: 32,
          }}
        >
          <Text className="text-[26px] leading-[31px] font-bold text-ink-primary">
            {expired ? 'Đã hết thời gian làm bài' : 'Nộp bài kiểm tra?'}
          </Text>
          <View className="gap-3 rounded-[20px] bg-surface p-4">
            <Text className="text-[12px] leading-[17px] text-ink-secondary">{a.title}</Text>
            <Text className="text-[12px] leading-[17px] font-semibold text-ink-primary">
              Đã trả lời {count} / {total} câu
            </Text>
          </View>
          {expired && (
            <View className="gap-1 rounded-xl bg-warning-soft p-3.5">
              <Text className="font-semibold text-ink-primary">
                {submit.isError || submit.isPaused ? 'Chờ đồng bộ' : 'Hết giờ · Đang nộp bài'}
              </Text>
              <Text className="text-[12px] text-ink-secondary">
                Chỉ ghi nhận các câu trả lời đã lưu đúng hạn.
              </Text>
            </View>
          )}
          <View className="gap-3 rounded-[20px] bg-surface p-4">
            <Text className="text-[18px] leading-6 font-semibold text-ink-primary">
              {expired
                ? 'Đã hết thời gian làm bài'
                : count === total
                  ? 'Bạn đã trả lời tất cả các câu hỏi'
                  : 'Bạn còn ' + (total - count) + ' câu chưa trả lời'}
            </Text>
            <Text className="text-[14px] leading-5 text-ink-primary">
              {expired
                ? 'Hệ thống tự động gửi những câu trả lời đã lưu. Khi mất mạng, bài ở trạng thái chờ đồng bộ. Chỉ hiện đã nộp khi nhận được xác nhận.'
                : count === total
                  ? 'Sau khi nộp, bạn không thể sửa bài.'
                  : 'Bạn có thể tiếp tục làm các câu còn thiếu hoặc xác nhận nộp những câu đã hoàn thành.'}
            </Text>
            {!!error && (
              <Text accessibilityRole="alert" className="text-danger">
                {errorMessage(error)}
              </Text>
            )}
            {expired ? (
              <>
                {submit.isError && <Button label="Thử lại" onPress={retry} />}
                <Button label="Về danh sách bài tập" onPress={list} />
              </>
            ) : (
              <>
                <Button
                  size="md"
                  variant="outline"
                  disabled={submit.isPending}
                  label="Tiếp tục làm bài"
                  onPress={() => setConfirm(false)}
                />
                <Button
                  size="md"
                  label="Xác nhận nộp bài"
                  loading={submit.isPending || save.isPending}
                  disabled={busy}
                  onPress={() => finish({ answers })}
                />
              </>
            )}
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  const nav = (
    <View className="mt-1 gap-2.5">
      <Button
        textClassName="font-normal"
        label="Nộp bài kiểm tra"
        loading={submit.isPending}
        disabled={busy || save.isPending}
        onPress={() => setConfirm(true)}
      />
      <Button
        label="Tiếp tục làm bài"
        textClassName="font-normal"
        variant="outline"
        onPress={resume}
      />
    </View>
  );
  return (
    <ScreenContainer bottomSafeArea>
      <Header title={grid ? 'Danh sách câu hỏi' : a.title} back={grid ? resume : questionList} />
      {(error || save.isPaused || submit.isPaused) && (
        <View className="mx-5 flex-row items-center gap-2 rounded-xl bg-warning-soft p-3">
          <WifiOff size={18} color={colors.warning} />
          <Text className="flex-1 text-[12px] text-ink-primary">
            {error
              ? errorMessage(error)
              : expired
                ? 'Hết giờ · Đang nộp bài'
                : 'Mất kết nối mạng · Chờ đồng bộ câu trả lời.'}
          </Text>
          {!!error && (
            <Pressable disabled={submit.isPending || save.isPending} onPress={retry}>
              <Text className="text-primary">Thử lại</Text>
            </Pressable>
          )}
        </View>
      )}
      {grid ? (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[26px] font-bold tracking-[-0.5px] text-ink-primary">
              Kiểm tra lần cuối.
            </Text>
            <Timer sec={sec} />
          </View>
          <Text className="text-[14px] text-ink-secondary">
            {a.title} · {total} câu · {a.duration} phút
          </Text>
          <View className="gap-3 rounded-[20px] bg-surface p-4">
            <View className="flex-row justify-between">
              <Text className="text-[12px] text-ink-secondary">Đã trả lời</Text>
              <Text className="text-[13px] font-bold text-ink-primary">
                {count} / {total} câu
              </Text>
            </View>
            <Progress value={count} total={total} />
            <View className="flex-row gap-3">
              <Badge label={count + ' đã làm'} />
              <Badge tone="neutral" label={total - count + ' chưa làm'} />
            </View>
          </View>
          <View className="flex-row flex-wrap gap-3">
            {answers.map((answer, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={'Câu ' + (i + 1)}
                onPress={() => {
                  setIndex(i);
                  resume();
                }}
                className={cn(
                  'h-[60px] w-[60px] items-center justify-center rounded-xl',
                  answer.length ? 'bg-primary-soft' : 'border border-border bg-surface',
                  flags.includes(i) && 'border-2 border-warning',
                )}
              >
                <Text
                  className={cn(
                    'text-[18px] font-semibold',
                    answer.length ? 'text-primary' : 'text-ink-secondary',
                  )}
                >
                  {i + 1}
                </Text>
                {flags.includes(i) && <Text className="text-[10px] text-warning">⚑ Xem lại</Text>}
              </Pressable>
            ))}
          </View>
          <Text className="text-[12px] leading-[17px] text-ink-secondary">
            Nền xanh: đã làm · Viền xám: chưa làm Viền vàng ⚑: đánh dấu xem lại
            {flags.length
              ? ' (câu ' +
                flags
                  .map((f) => f + 1)
                  .sort((a, b) => a - b)
                  .join(', ') +
                ')'
              : ''}
          </Text>
          {nav}
        </ScrollView>
      ) : (
        <>
          <View className="gap-3 px-5 pb-5 pt-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] font-bold text-ink-primary">
                Câu {index + 1}/{total}
              </Text>
              <Timer sec={sec} />
            </View>
            <Progress value={index + 1} total={total} />
            {sec <= 60 && (
              <Text className="rounded-xl bg-danger-soft p-3.5 text-[13px] font-semibold text-ink-primary">
                Còn 1 phút. Hãy kiểm tra và nộp bài.
              </Text>
            )}
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 text-[12px] text-ink-secondary" numberOfLines={1}>
                {a.title} ·{' '}
                {(10 / total).toLocaleString('vi-VN', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 2,
                })}{' '}
                điểm/câu
              </Text>
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={flagged ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}
                onPress={() => {
                  setFlags(flagged ? flags.filter((i) => i !== index) : [...flags, index]);
                  toast(flagged ? 'Đã bỏ đánh dấu câu hỏi' : 'Đã đánh dấu xem lại câu này', 'info');
                }}
              >
                <Flag
                  size={18}
                  color={flagged ? colors.warning : colors.primary}
                  fill={flagged ? colors.warning : 'transparent'}
                />
              </Pressable>
            </View>
          </View>
          <ScrollView
            key={index}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 20 }}
          >
            <Badge
              className="h-[25px] justify-center"
              label={
                q.type === 'multiple'
                  ? 'Chọn nhiều đáp án'
                  : q.type === 'short'
                    ? 'Điền từ · Trả lời ngắn'
                    : 'Chọn 1 đáp án'
              }
            />
            <Text className="text-[18px] font-bold leading-[26px] text-ink-primary">
              {q.prompt}
            </Text>
            {!!q.hint && (
              <View
                className={
                  q.type === 'short'
                    ? 'rounded-[20px] bg-surface p-4'
                    : 'gap-3 rounded-[20px] bg-primary-soft p-4'
                }
              >
                {q.type !== 'short' && (
                  <Text className="text-[12px] text-ink-secondary">Gợi nhớ kiến thức</Text>
                )}
                <Text
                  className={
                    q.type === 'short'
                      ? 'text-[18px] leading-[26px] text-ink-primary'
                      : 'text-[14px] font-semibold text-ink-primary'
                  }
                >
                  {q.hint}
                </Text>
              </View>
            )}
            {q.type === 'multiple' && (
              <View className="gap-2 rounded-xl bg-primary-soft p-3.5">
                <Text className="text-[13px] font-semibold text-ink-primary">
                  Chọn tất cả đáp án đúng
                </Text>
                <Text className="text-[12px] leading-[17px] text-ink-secondary">
                  Câu chỉ được tính điểm khi bạn chọn đủ và không chọn thừa.
                </Text>
              </View>
            )}
            {q.type === 'short' ? (
              <>
                <View className="gap-2">
                  <Text className="text-[13px] text-ink-primary">Câu trả lời của bạn</Text>
                  <TextInput
                    multiline
                    maxLength={200}
                    accessibilityLabel="Câu trả lời của bạn"
                    editable={!busy}
                    value={selected[0] ?? ''}
                    onChangeText={(v) => change(v.trim() ? [v] : [])}
                    textAlignVertical="top"
                    className="h-[147px] rounded-xl border border-border bg-surface p-4 text-[14px] text-ink-secondary"
                  />
                </View>
                <Text className="text-[12px] text-ink-secondary">
                  {selected[0]?.length ?? 0} / 200 ký tự ·{' '}
                  {pending ? 'Chưa đồng bộ' : 'Đã lưu tự động'}
                </Text>
                <View className="rounded-xl bg-primary-soft p-4">
                  <Text className="text-[13px] font-semibold text-ink-primary">
                    Trả lời ngắn gọn
                  </Text>
                </View>
              </>
            ) : (
              q.options.map((option, i) => {
                const checked = selected.includes(option),
                  single = q.type === 'single';
                return (
                  <Pressable
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel={option}
                    accessibilityState={{ selected: checked }}
                    key={option}
                    className={cn(
                      'min-h-[64px] flex-row items-center gap-3 rounded-xl border px-[17px] py-3',
                      checked ? 'border-primary bg-primary-soft' : 'border-border bg-surface',
                    )}
                    onPress={() =>
                      change(
                        single
                          ? [option]
                          : checked
                            ? selected.filter((v) => v !== option)
                            : [...selected, option],
                      )
                    }
                  >
                    <View
                      className={cn(
                        'h-5 w-5 items-center justify-center border-2',
                        single ? 'rounded-full' : 'rounded-[4px]',
                        checked ? 'border-primary' : 'border-slate-400',
                        checked && !single && 'bg-primary',
                      )}
                    >
                      {checked &&
                        (single ? (
                          <View className="h-3 w-3 rounded-full bg-primary" />
                        ) : (
                          <Check size={14} color="white" />
                        ))}
                    </View>
                    <Text
                      className={cn(
                        'flex-1 text-[14px] text-ink-primary',
                        checked && 'font-semibold',
                      )}
                    >
                      {String.fromCharCode(65 + i)}. {option}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
          <View className="gap-3 px-5 pb-11 pt-4">
            {!disconnected && (
              <View className="flex-row justify-between">
                <Pressable disabled={index === 0} onPress={() => setIndex(index - 1)}>
                  <Text className="text-[13px] text-primary">‹ Câu trước</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={questionList}>
                  <Text className="text-[13px] text-primary">Danh sách câu hỏi</Text>
                </Pressable>
              </View>
            )}
            {disconnected ? (
              <>
                <Button label="Kết nối lại" disabled={save.isPending} onPress={retry} />
                <Button label="Danh sách câu hỏi" variant="outline" onPress={questionList} />
              </>
            ) : (
              <Button
                textClassName="font-normal"
                label={last ? 'Nộp bài kiểm tra' : 'Câu tiếp theo →'}
                disabled={busy || (last && save.isPending)}
                onPress={() => (last ? setConfirm(true) : setIndex(index + 1))}
              />
            )}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
function Summary({ a }: { a: Attempt }) {
  const elapsed = Math.max(
    0,
    Math.round((Date.parse(a.finishedAt!) - Date.parse(a.startedAt)) / 1000),
  );
  const waiting = a.score === null;
  return (
    <>
      <Header
        title="Kết quả bài kiểm tra"
        back={() => (router.canGoBack() ? router.back() : list())}
      />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 16, gap: 20 }}>
        <Text className="text-[26px] font-bold leading-8 tracking-[-0.5px] text-ink-primary">
          {waiting ? 'Bài làm đã được ghi nhận.' : 'Kết quả của bạn.'}
        </Text>
        <Text className="text-[14px] leading-[19px] text-ink-secondary">Kiểm tra · {a.title}</Text>
        <View className="items-center gap-[18px] rounded-[20px] bg-surface px-6 py-6">
          {waiting ? (
            <Clock size={64} strokeWidth={0.75} color={colors.primary} />
          ) : (
            <Text className="text-[38px] font-bold text-primary">{a.score}/10</Text>
          )}
          <Text className="text-[20px] font-bold text-ink-primary">
            {waiting ? 'Chờ GV công bố điểm' : 'Điểm bài kiểm tra'}
          </Text>
          {waiting && (
            <Text className="text-center text-[13px] leading-[19px] text-ink-secondary">
              Kết quả và đáp án sẽ hiển thị sau khi giảng viên công bố.
            </Text>
          )}
        </View>
        <View className="gap-2 rounded-[20px] bg-surface px-4 py-5">
          {[
            'Đã trả lời   ' +
              a.answers.filter((v) => v.length).length +
              ' / ' +
              a.questions.length +
              ' câu',
            'Thời gian làm bài   ' + Math.floor(elapsed / 60) + ' phút ' + (elapsed % 60) + ' giây',
            'Nộp lúc   ' +
              new Date(a.finishedAt!).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
            'Lần làm   ' + a.number + ' / ' + a.attemptsAllowed,
          ].map((row) => (
            <Text key={row} className="text-[13px] font-medium leading-[19px] text-ink-secondary">
              {row}
            </Text>
          ))}
        </View>
        {!waiting && (
          <Button label="Xem lại bài & nhận xét" onPress={() => go(routes.QUIZ_REVIEW, a.id)} />
        )}
      </ScrollView>
      <View className="px-5 pb-11">
        <Button
          label="Về danh sách bài tập"
          variant={waiting ? 'primary' : 'outline'}
          onPress={list}
        />
      </View>
    </>
  );
}
function Review({ a }: { a: Attempt }) {
  const back = () => (router.canGoBack() ? router.back() : go(routes.QUIZ_RESULT, a.id, {}, true));
  return (
    <>
      <Header title="Xem lại bài & nhận xét" back={back} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        {a.questions.map((q, i) => (
          <View key={i} className="gap-3 rounded-[18px] bg-surface p-4">
            <Badge
              className="h-[25px] justify-center"
              label={
                'Câu ' +
                (i + 1) +
                ' · ' +
                (10 / a.questions.length).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) +
                ' điểm'
              }
            />
            <Text className="text-[15px] font-bold leading-[22px] text-ink-primary">
              {q.prompt}
            </Text>
            <Text className="text-[13px] text-ink-secondary">
              Bài làm của bạn: {a.answers[i].join(', ') || '(Bỏ trống)'}
            </Text>
            {q.options.map((o) => (
              <Text
                key={o}
                className={cn(
                  'rounded-xl px-3 py-2.5 text-[13px] text-ink-primary',
                  q.key?.includes(o)
                    ? 'bg-success-soft'
                    : a.answers[i].includes(o)
                      ? q.key
                        ? 'bg-danger-soft'
                        : 'bg-primary-soft'
                      : 'bg-background',
                )}
              >
                {o}
                {q.key?.includes(o) ? '  ✓' : ''}
              </Text>
            ))}
            {q.key && q.type === 'short' && (
              <Text className="text-[12px] text-success">Đáp án gợi ý: {q.key.join(', ')}</Text>
            )}
            {!!q.explanation && (
              <View className="rounded-xl bg-primary-soft p-3">
                <Text className="text-[12px] font-bold text-primary">Giải thích</Text>
                <Text className="mt-1 text-[12px] leading-[18px] text-ink-secondary">
                  {q.explanation}
                </Text>
              </View>
            )}
          </View>
        ))}
        <Button label="Về kết quả" onPress={back} />
      </ScrollView>
    </>
  );
}
