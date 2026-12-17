import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Link2, X } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppError } from '@/api/errors';
import { AppText } from '@/components/app-text';
import { ActivationShell } from '@/components/nfc/activation-shell';
import { StepButton } from '@/components/nfc/step-button';
import { normalizeInviteToken } from '@/features/nfc/link-mode';
import { useLinkInvitePreview } from '@/features/nfc/use-tag-links';
import { useI18n } from '@/i18n';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { gradients } from '@/theme/gradients';
import { colors, radius, spacing } from '@/theme/tokens';

/**
 * A linked-card invite opened in the app (`https://<web>/encadenar/{token}`
 * → `/activate/invite/{token}`): someone shared their memory so the card
 * they gave me (Papá's, the uncle's…) opens it too. Public preview, then
 * log in if needed and continue the activation with `link_invite`.
 */
export default function LinkInviteScreen() {
  const { t } = useI18n();
  const { token: param } = useLocalSearchParams<{ token?: string }>();
  const token = normalizeInviteToken(typeof param === 'string' ? param : '');
  const status = useAuthStore((s) => s.status);
  const setPendingDeepLink = useUiStore((s) => s.setPendingDeepLink);
  const preview = useLinkInvitePreview(token);

  const data = preview.data;
  const gone = !token || (preview.error instanceof AppError && (preview.error.kind === 'not_found' || preview.error.status === 410)) || data?.valid === false;
  const next = `/activate?invite=${encodeURIComponent(token ?? '')}`;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace(status === 'authenticated' ? '/(tabs)' : '/welcome');
  }

  function goToAuth(screen: '/login' | '/register') {
    setPendingDeepLink(next);
    router.push(screen);
  }

  const title = data?.story_title?.trim() || data?.title?.trim() || t('un recuerdo');
  const owner = data?.owner_first_name?.trim() || null;

  return (
    <ActivationShell
      stepKey={preview.isPending && token ? 'loading' : gone ? 'gone' : preview.isError ? 'error' : 'invite'}
      title={t('Encadenar mi tarjeta')}
      leading={{ icon: X, label: t('Cerrar'), onPress: close }}
      footer={
        gone ? (
          <StepButton label={t('Activar mi tarjeta sin invitación')} variant="secondary" onPress={() => router.replace('/activate' as Href)} />
        ) : preview.isError ? (
          <StepButton label={t('Reintentar')} variant="secondary" onPress={() => void preview.refetch()} />
        ) : data ? (
          status === 'authenticated' ? (
            <StepButton label={t('Continuar con mi tarjeta')} onPress={() => router.replace(next as Href)} />
          ) : (
            <>
              <StepButton label={t('Iniciar sesión')} onPress={() => goToAuth('/login')} />
              <StepButton label={t('Crear cuenta')} variant="secondary" onPress={() => goToAuth('/register')} />
            </>
          )
        ) : null
      }>
      {preview.isPending && token ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
          <AppText variant="body" tone="muted">
            {t('Abriendo la invitación…')}
          </AppText>
        </View>
      ) : gone ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="title" accessibilityRole="header">
            {t('Esta invitación ya no está disponible')}
          </AppText>
          <AppText variant="body" tone="muted">
            {t('Pide a quien te la envió un enlace nuevo. También puedes activar tu tarjeta y elegir qué abrirá.')}
          </AppText>
        </View>
      ) : preview.isError || !data ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="title" accessibilityRole="header">
            {t('No pudimos abrir la invitación')}
          </AppText>
          <AppText variant="body" tone="muted">
            {t('Revisa tu conexión e inténtalo de nuevo.')}
          </AppText>
        </View>
      ) : (
        <>
          <Animated.View entering={FadeInDown.springify().damping(20)} style={styles.cover}>
            {data.cover_url ? (
              <Image source={{ uri: data.cover_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={240} accessibilityIgnoresInvertColors />
            ) : (
              <LinearGradient colors={gradients.carbon} style={StyleSheet.absoluteFill} />
            )}
            <Animated.View entering={ZoomIn.delay(200).springify().damping(14)} style={styles.badge}>
              <Link2 size={22} color={colors.onGold} strokeWidth={2.2} />
            </Animated.View>
          </Animated.View>
          <AppText variant="label" style={{ color: colors.accent, letterSpacing: 2 }}>
            {t('INVITACIÓN')}
          </AppText>
          <AppText variant="title" accessibilityRole="header">
            {owner ? t('{owner} te invita a encadenar tu tarjeta', { owner }) : t('Te invitaron a encadenar tu tarjeta')}
          </AppText>
          <AppText variant="body" tone="muted">
            {t('Tu tarjeta abrirá «{title}» para siempre. Ten a la mano el código de activación que viene con ella.', { title })}
          </AppText>
        </>
      )}
    </ActivationShell>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 200 },
  cover: { width: '100%', aspectRatio: 16 / 10, borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.black, alignItems: 'flex-start', justifyContent: 'flex-end', padding: spacing.md },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.goldDim,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 3,
  },
});
