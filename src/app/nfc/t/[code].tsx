import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Link2, X } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { getTag } from '@/api/activation';
import { AppError } from '@/api/errors';
import { AppText } from '@/components/app-text';
import { ActivationShell } from '@/components/nfc/activation-shell';
import { StepButton } from '@/components/nfc/step-button';
import { linkedDestination } from '@/features/nfc/link-mode';
import { webOrigin } from '@/features/nfc/use-activation';
import { parseHttpUrl } from '@/features/nfc/url-policy';
import { useI18n } from '@/i18n';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { colors, radius, spacing } from '@/theme/tokens';

function ownUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const parsed = parseHttpUrl(url);
  return parsed && parsed.scheme === webOrigin.scheme && parsed.host.replace(/^www\./, '') === webOrigin.host.replace(/^www\./, '') ? url : null;
}

/**
 * A chip that already carries a Finisher Legacy URL (`https://<web>/t/{code}`),
 * read in-app by the scanner or the activation flow. Public lookup
 * (`GET /tags/{code}`), so it works with or without a session.
 */
export default function TagScreen() {
  const { t } = useI18n();
  const { code = '' } = useLocalSearchParams<{ code: string }>();
  const status = useAuthStore((s) => s.status);
  const setPendingDeepLink = useUiStore((s) => s.setPendingDeepLink);
  const query = useQuery({ queryKey: ['legacy-tag', code], queryFn: () => getTag(code), enabled: code.length >= 8 });

  const tag = query.data;
  const storyUrl = ownUrl(tag?.story_url);
  const design = tag?.tag?.design;
  // Someone else's piece with no public story (e.g. a Tarjeta de ánimo): the
  // web page of the chip knows where it leads (send cheer, public profile…).
  // A bound Tarjeta de ánimo opens its "Envíame ánimo" page (send a cheer).
  const animoUrl = ownUrl(tag?.animo_url);
  const isCheer = tag?.purpose === 'cheer';
  // Linked card (tarjeta encadenada): opens its memory / profile directly, whoever taps it.
  const link = tag?.link ?? null;
  const holder = link?.holder_name?.trim() || null;
  const signedIn = status === 'authenticated';
  // In the app only when this person may see it (`story_public_id` comes back only then); the web otherwise.
  const linkedPath = signedIn && link && (link.type === 'athlete' || tag?.story_public_id) ? linkedDestination(link) : null;
  const linkedWebUrl = link
    ? link.type === 'athlete'
      ? (ownUrl(link.profile_url) ?? (link.athlete_slug ? `${webOrigin.scheme}://${webOrigin.host}/@${link.athlete_slug}` : null))
      : (storyUrl ?? (tag ? `${webOrigin.scheme}://${webOrigin.host}/t/${tag.code}` : null))
    : null;
  const webTagUrl = tag && !animoUrl && !isCheer && !storyUrl && !tag.can_activate && !tag.owned_by_me && tag.status === 'taken' ? `${webOrigin.scheme}://${webOrigin.host}/t/${tag.code}` : null;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace(status === 'authenticated' ? '/(tabs)' : '/welcome');
  }

  function activate() {
    if (status !== 'authenticated') {
      setPendingDeepLink('/activate');
      router.push('/login');
      return;
    }
    router.replace('/activate' as Href);
  }

  // Open the linked destination once: in the app when signed in and allowed to see it, on the web otherwise.
  const opened = useRef(false);
  useEffect(() => {
    if (!tag || !link || opened.current) return;
    if (linkedPath) {
      opened.current = true;
      router.replace(linkedPath as Href);
    } else if (linkedWebUrl) {
      opened.current = true;
      WebBrowser.openBrowserAsync(linkedWebUrl).catch(() => {});
    }
  }, [tag, link, linkedPath, linkedWebUrl]);

  function openLinked() {
    if (linkedPath) router.replace(linkedPath as Href);
    else if (linkedWebUrl) WebBrowser.openBrowserAsync(linkedWebUrl).catch(() => {});
  }

  const notFound = query.error instanceof AppError && query.error.kind === 'not_found';

  return (
    <ActivationShell
      stepKey={query.isPending ? 'loading' : query.isError ? 'error' : 'tag'}
      title="Finisher Legacy"
      leading={{ icon: X, label: t('Cerrar'), onPress: close }}
      footer={
        tag ? (
          <>
            {animoUrl ? (
              <StepButton
                label={tag.owned_by_me ? t('Ver mi página de ánimo') : t('Enviar ánimo')}
                variant={tag.owned_by_me ? 'secondary' : 'primary'}
                onPress={() => WebBrowser.openBrowserAsync(animoUrl).catch(() => {})}
              />
            ) : null}
            {link && (linkedWebUrl || linkedPath) ? (
              <StepButton label={link.type === 'athlete' ? t('Ver perfil') : t('Ver historia')} onPress={openLinked} />
            ) : storyUrl ? (
              <StepButton label={t('Ver historia')} onPress={() => WebBrowser.openBrowserAsync(storyUrl)} />
            ) : null}
            {webTagUrl ? <StepButton label={t('Abrir')} onPress={() => WebBrowser.openBrowserAsync(webTagUrl)} /> : null}
            {tag.can_activate ? <StepButton label={t('Activar mi Finisher Legacy')} variant={storyUrl ? 'secondary' : 'primary'} onPress={activate} /> : null}
            {tag.owned_by_me && !isCheer ? <StepButton label={t('Ir a mi Legacy')} variant="plain" onPress={() => router.replace('/legacy')} /> : null}
          </>
        ) : notFound ? (
          <StepButton label={t('Cerrar')} variant="secondary" onPress={close} />
        ) : query.isError ? (
          <StepButton label={t('Reintentar')} variant="secondary" onPress={() => query.refetch()} />
        ) : null
      }>
      {query.isPending ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
          <AppText variant="body" tone="muted">
            {t('Leyendo tu Finisher Legacy…')}
          </AppText>
        </View>
      ) : query.isError || !tag ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="title" accessibilityRole="header">
            {notFound ? t('No reconocemos este Finisher Legacy') : t('No pudimos cargarlo')}
          </AppText>
          <AppText variant="body" tone="muted">
            {notFound ? t('Este chip no está registrado. Si crees que es un error, escríbenos a hola@finisherlegacy.com.') : t('Revisa tu conexión e inténtalo de nuevo.')}
          </AppText>
        </View>
      ) : (
        <>
          {design?.image_url ? <Image source={{ uri: design.image_url }} style={styles.image} contentFit="cover" accessibilityIgnoresInvertColors /> : null}
          {holder ? (
            <Animated.View entering={ZoomIn.springify().damping(16)} style={styles.holderChip} accessibilityLabel={t('Tarjeta de {holder}', { holder })}>
              <Link2 size={13} color={colors.accent} strokeWidth={2.2} />
              <AppText variant="caption" numberOfLines={1} style={{ color: colors.foreground }}>
                {t('Tarjeta de {holder}', { holder })}
              </AppText>
            </Animated.View>
          ) : null}
          <AppText variant="label" style={{ color: colors.accent, letterSpacing: 2 }}>
            {(tag.tag?.collection ?? 'FINISHER LEGACY').toUpperCase()}
          </AppText>
          <AppText variant="title" accessibilityRole="header">
            {design?.product_name ?? (isCheer ? t('Tarjeta de ánimo') : 'Finisher Legacy')}
          </AppText>
          {animoUrl && !tag.owned_by_me ? (
            <AppText variant="body">{t('Graba un mensaje o escribe unas palabras para darle ánimo. No necesitas cuenta.')}</AppText>
          ) : null}
          {design?.variant_name ? (
            <AppText variant="body" tone="muted">
              {design.variant_name}
            </AppText>
          ) : null}
          {tag.message ? (
            <AppText variant="body" tone="muted">
              {tag.message}
            </AppText>
          ) : null}
          {tag.display_code ? (
            <AppText variant="caption" tone="muted">
              {tag.display_code}
            </AppText>
          ) : null}
        </>
      )}
    </ActivationShell>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 200 },
  holderChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, height: 30, borderRadius: 15, backgroundColor: colors.goldWash },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted },
});
