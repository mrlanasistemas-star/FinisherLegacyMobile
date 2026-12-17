import { router, useLocalSearchParams, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Check, Link2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { GoldBurst } from '@/components/nfc/gold-burst';
import { StepButton } from '@/components/nfc/step-button';
import { webOrigin } from '@/features/nfc/use-activation';
import { parseHttpUrl } from '@/features/nfc/url-policy';
import { useI18n } from '@/i18n';
import { colors, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

function ownUrl(url: string | undefined): string | null {
  if (!url) return null;
  const parsed = parseHttpUrl(url);
  if (!parsed || parsed.scheme !== webOrigin.scheme) return null;
  return parsed.host.replace(/^www\./, '') === webOrigin.host.replace(/^www\./, '') ? url : null;
}

function formatCode(code: string): string {
  return (code.replace(/[^A-Za-z0-9]/g, '').toUpperCase().match(/.{1,4}/g) ?? []).join('-');
}

/** Step 5 — activated, verified and confirmed by the backend. */
export default function ActivationSuccessScreen() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { tagCode = '', storyUrl, editUrl, storyId, cheerTitle, linked, linkedTitle, holder, athlete, own } = useLocalSearchParams<{
    tagCode?: string;
    storyUrl?: string;
    editUrl?: string;
    storyId?: string;
    cheerTitle?: string;
    /** Linked card: `story` (one memory, several cards) or `profile`. */
    linked?: string;
    linkedTitle?: string;
    holder?: string;
    athlete?: string;
    /** `0` when the linked memory belongs to someone else (invite). */
    own?: string;
  }>();
  const othersStory = linked === 'story' && own === '0';
  const cardWebUrl = /^[A-Za-z0-9]{8,24}$/.test(tagCode) ? `${webOrigin.scheme}://${webOrigin.host}/t/${tagCode}` : null;
  const linkedTo = linked === 'story' || linked === 'profile' ? linked : null;
  const athleteSlug = athlete && /^[A-Za-z0-9_.-]+$/.test(athlete) ? athlete : null;
  // Tarjeta de ánimo NFC: no story — it opens the cheer link it was bound to.
  const cheerCard = cheerTitle !== undefined && !storyId;
  const completeUrl = ownUrl(editUrl) ?? ownUrl(storyUrl);
  // The memory is built in the app (race data, story, photos); the web page stays as the fallback.
  const nativeStory = storyId && /^[a-z0-9]{8,16}$/.test(storyId) ? storyId : null;

  function completeStory() {
    if (nativeStory) {
      // Leave the story underneath, so "back" from the editor lands on the memory, not on this screen.
      router.replace(`/stories/${nativeStory}` as Href);
      router.push(`/stories/${nativeStory}/edit` as Href);
    } else if (completeUrl) {
      void WebBrowser.openBrowserAsync(completeUrl);
    }
  }

  useEffect(() => {
    haptics.success();
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <GoldBurst size={260} />
          <Animated.View entering={ZoomIn.springify().damping(14).stiffness(160)} style={styles.check}>
            <Check size={40} color={colors.onGold} strokeWidth={2.4} />
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(180).springify().damping(20)} style={{ gap: spacing.sm, alignItems: 'center' }}>
          <AppText variant="label" style={{ color: colors.accent, letterSpacing: 2.5 }}>
            {cheerCard ? t('ACTIVADA') : linkedTo ? t('ENCADENADA') : t('ACTIVADO')}
          </AppText>
          <AppText variant="title" align="center" accessibilityRole="header" style={linkedTo ? { fontSize: 24, lineHeight: 30 } : undefined}>
            {cheerCard ? t('Tu Tarjeta de ánimo está lista') : linkedTo ? linkedHeadline(t, linkedTo, linkedTitle, holder) : t('Tu Finisher Legacy ya es tuyo')}
          </AppText>
          {linkedTo ? (
            <Animated.View entering={ZoomIn.delay(320).springify().damping(16)} style={styles.linkChip}>
              <Link2 size={14} color={colors.accent} strokeWidth={2.2} />
              <AppText variant="caption" style={{ color: colors.foreground }} numberOfLines={1}>
                {t('Vínculo permanente')}
              </AppText>
            </Animated.View>
          ) : null}
          <AppText variant="body" tone="muted" align="center">
            {linkedTo
              ? t('Cada vez que alguien acerque esta tarjeta a su teléfono abrirá lo mismo que tus otras tarjetas. Puedes ver todas en tu recuerdo, en Tarjetas encadenadas.')
              : cheerCard
              ? cheerTitle
                ? t('Ahora abre «{title}». Quien la acerque a su celular podrá dejarte un mensaje de voz, sin cuenta ni app.', { title: cheerTitle })
                : t('Quien la acerque a su celular podrá dejarte un mensaje de voz, sin cuenta ni app.')
              : t('Quedó escrito y verificado. Cada vez que alguien lo acerque a su teléfono verá tu historia.')}
          </AppText>
          {tagCode ? (
            <AppText variant="caption" tone="muted" align="center" accessibilityLabel={t('Código {code}', { code: tagCode.split('').join(' ') })}>
              {formatCode(tagCode)}
            </AppText>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
        {cheerCard ? (
          <StepButton label={t('Ver mis tarjetas')} onPress={() => router.replace('/training/share' as Href)} />
        ) : (
          <>
            {othersStory && cardWebUrl ? (
              <StepButton label={t('Ver el recuerdo')} onPress={() => void WebBrowser.openBrowserAsync(cardWebUrl)} />
            ) : linkedTo === 'story' && nativeStory ? (
              <StepButton label={t('Ver el recuerdo')} onPress={() => router.replace(`/stories/${nativeStory}` as Href)} />
            ) : linkedTo === 'profile' && athleteSlug ? (
              <StepButton label={t('Ver mi perfil')} onPress={() => router.replace(`/athlete/${athleteSlug}` as Href)} />
            ) : null}
            {!linkedTo && (nativeStory || completeUrl) ? <StepButton label={t('Completar mi recuerdo')} onPress={completeStory} /> : null}
            <StepButton label={t('Ir a mi Legacy')} variant={nativeStory || completeUrl || (linkedTo === 'profile' && athleteSlug) ? 'plain' : 'primary'} onPress={() => router.replace('/legacy')} />
          </>
        )}
      </View>
    </View>
  );
}

/** "Tarjeta encadenada a {story} · para {holder}" — whole sentences per case so each translates naturally. */
function linkedHeadline(t: ReturnType<typeof useI18n>['t'], to: 'story' | 'profile', title: string | undefined, holder: string | undefined): string {
  const who = holder?.trim();
  const story = title?.trim();
  if (to === 'profile') return who ? t('Tarjeta encadenada a tu perfil · para {holder}', { holder: who }) : t('Tarjeta encadenada a tu perfil');
  if (story) return who ? t('Tarjeta encadenada a «{story}» · para {holder}', { story, holder: who }) : t('Tarjeta encadenada a «{story}»', { story });
  return who ? t('Tarjeta encadenada al recuerdo · para {holder}', { holder: who }) : t('Tarjeta encadenada al recuerdo');
}

const styles = StyleSheet.create({
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.goldWash,
  },
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, gap: spacing.lg },
  hero: { height: 220, alignItems: 'center', justifyContent: 'center' },
  check: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.goldDim,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 3,
  },
  footer: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline },
});
