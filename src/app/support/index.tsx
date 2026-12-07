import { router } from 'expo-router';
import { HeartHandshake, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandRefreshControl } from '@/components/motion/brand-refresh-control';
import { StaggerItem } from '@/components/motion/reveal';
import { AppError } from '@/api/errors';
import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { MascotTip } from '@/components/brand/mascot-tip';
import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FormInput } from '@/components/form-input';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { Badge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { useCreateSupportSession, useSupportSessions } from '@/hooks/use-support';
import { spacing } from '@/theme/tokens';
import { describeSupportStatus } from '@/utils/support-status';
import type { SupportSessionSummary } from '@/types/models';
import { useI18n } from '@/i18n';
import { LIST_PERF } from '@/components/ui/list-perf';

function SessionRow({ session, onPress }: { session: SupportSessionSummary; onPress: () => void }) {
  const { t } = useI18n();
  const statusCopy = describeSupportStatus(session.status);

  return (
    <Card onPress={onPress} style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          {session.title}
        </AppText>
        <Badge label={statusCopy.label} variant={statusCopy.variant} />
      </View>
      <AppText variant="caption" tone="muted">
        {[session.allow_text ? t('Mensajes de texto') : null, session.allow_audio ? t('Mensajes de voz') : null]
          .filter(Boolean)
          .join(' · ') || t('Sin canales activos')}
      </AppText>
    </Card>
  );
}

export default function SupportScreen() {
  const { t } = useI18n();
  const { data, isPending, isError, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useSupportSessions();
  const createSession = useCreateSupportSession();
  const insets = useSafeAreaInsets();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const sessions = useMemo<SupportSessionSummary[]>(() => data?.pages.flatMap((page) => page.rows) ?? [], [data]);

  async function handleCreate() {
    setFormError(null);
    if (title.trim().length === 0) {
      setFormError(t('Ponle un nombre a tu sesión de apoyo.'));
      return;
    }
    try {
      const session = await createSession.mutateAsync({ title: title.trim() });
      setCreating(false);
      setTitle('');
      router.push(`/support/${session.id}`);
    } catch (error) {
      setFormError(error instanceof AppError ? error.message : t('No pudimos crear tu sesión de apoyo.'));
    }
  }

  const header = (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm }}>
      <ScreenHeader title={t('Mi equipo de apoyo')} />
      <MascotTip
        id="support-intro"
        message={t('Las personas que te apoyan pueden dejarte mensajes que aparecen mientras corres. Comparte tu código con ellas.')}
      />
      <AppButton label={t('Nueva sesión de apoyo')} icon={Plus} size="md" onPress={() => setCreating(true)} fullWidth={false} />
    </View>
  );

  return (
    <Screen edges={['top', 'left', 'right']} padded={false}>
      {isPending ? (
        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <ScreenHeader title={t('Mi equipo de apoyo')} />
          <Skeleton height={90} radius={16} />
          <Skeleton height={90} radius={16} />
        </View>
      ) : isError ? (
        <View>
          {header}
          <ErrorState message={t('No pudimos cargar tu equipo de apoyo.')} onRetry={refetch} />
        </View>
      ) : sessions.length === 0 ? (
        <View>
          {header}
          <EmptyState
            icon={HeartHandshake}
            title={t('Aún no tienes sesiones de apoyo')}
            message={t('Crea una para que tu gente pueda dejarte mensajes durante tu próxima carrera.')}
          />
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => String(item.id)}
          {...LIST_PERF}
          ListHeaderComponent={header}
          contentContainerStyle={{ gap: spacing.sm, paddingBottom: insets.bottom + spacing.xl }}
          refreshControl={<BrandRefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => hasNextPage && fetchNextPage()}
          ListFooterComponent={isFetchingNextPage ? <Skeleton height={60} /> : null}
          renderItem={({ item, index }) => (
            <StaggerItem index={index} style={{ paddingHorizontal: spacing.lg }}>
              <SessionRow session={item} onPress={() => router.push(`/support/${item.id}`)} />
            </StaggerItem>
          )}
        />
      )}

      <Sheet visible={creating} onClose={() => setCreating(false)}>
        <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
          <AppText variant="subtitle">{t('Nueva sesión de apoyo')}</AppText>
          <FormInput label={t('Nombre||nombre de la sesión de apoyo')} value={title} onChangeText={setTitle} placeholder={t('Ej. Maratón CDMX 2026')} />
          {formError ? (
            <AppText variant="caption" tone="destructive">
              {formError}
            </AppText>
          ) : null}
          <AppButton label={t('Crear')} onPress={handleCreate} loading={createSession.isPending} />
        </View>
      </Sheet>
    </Screen>
  );
}
