import { useLocalSearchParams } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandRefreshControl } from '@/components/motion/brand-refresh-control';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Skeleton } from '@/components/skeleton';
import { AthleteRow } from '@/components/social/athlete-row';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TopBar } from '@/components/ui/top-bar';
import { useConnections } from '@/hooks/use-social';
import { colors, spacing } from '@/theme/tokens';
import type { AthleteSummary } from '@/types/social';
import { useI18n } from '@/i18n';
import { LIST_PERF } from '@/components/ui/list-perf';

type Kind = 'followers' | 'following';

/** Seguidores / Siguiendo — avatar, @username and a follow button per row. */
export default function ConnectionsScreen() {
  const { t } = useI18n();
  const params = useLocalSearchParams<{ username: string; kind?: string }>();
  const username = params.username ?? '';
  const [kind, setKind] = useState<Kind>(params.kind === 'following' ? 'following' : 'followers');
  const list = useConnections(username, kind);
  const rows = useMemo<AthleteSummary[]>(() => list.data?.pages.flatMap((p) => p.data) ?? [], [list.data]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <TopBar title={`@${username}`} />
        <SegmentedControl
          value={kind}
          onChange={setKind}
          options={[
            { value: 'followers', label: t('Seguidores') },
            { value: 'following', label: t('Siguiendo') },
          ]}
        />
      </View>

      {list.isPending ? (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <Skeleton height={48} />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </View>
      ) : list.isError ? (
        <ErrorState error={list.error} message={t('No pudimos cargar esta lista.')} onRetry={list.refetch} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.username ?? item.name}
          {...LIST_PERF}
          renderItem={({ item }) => <AthleteRow athlete={item} />}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 }}
          refreshControl={<BrandRefreshControl refreshing={list.isRefetching} onRefresh={list.refetch} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
          ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.accent} style={{ marginVertical: spacing.md }} /> : null}
          ListEmptyComponent={
            <EmptyState
              compact
              icon={Users}
              title={kind === 'followers' ? t('Aún sin seguidores') : t('Aún no sigue a nadie')}
              message={kind === 'followers' ? t('Cuando alguien siga este Legacy, aparecerá aquí.') : t('Los atletas que siga aparecerán aquí.')}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
