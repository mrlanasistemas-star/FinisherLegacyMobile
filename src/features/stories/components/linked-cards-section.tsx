import { router, type Href } from 'expo-router';
import { CreditCard, Plus, UserPlus } from 'lucide-react-native';
import { Share, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppError } from '@/api/errors';
import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { useCreateLinkInvite, useLinkedTags } from '@/features/nfc/use-tag-links';
import { useI18n } from '@/i18n';
import type { LinkedTag } from '@/schemas/tag-link';
import { showToast } from '@/stores/toastStore';
import { colors, fontFamily, radius, spacing } from '@/theme/tokens';
import { formatLongDate } from '@/utils/dates';
import { haptics } from '@/utils/haptics';

/** "••••-••••-NUNT" → "•••• NUNT": short enough to leave room for the last tap. */
function shortSerial(serial: string | null | undefined): string | null {
  const tail = serial?.split('-').pop()?.trim();
  return tail ? `•••• ${tail}` : null;
}

function day(value: string | null | undefined): string | null {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? formatLongDate(value.slice(0, 10)) : null;
}

/**
 * "Tarjetas encadenadas" on one of my memories: every NFC card of this
 * medal that opens it (mine, Dad's, the uncle's…), plus "Invitar a
 * alguien" — a link the other person opens to link the card I gave them
 * (native share sheet, WhatsApp-friendly text). Hidden while the endpoint
 * is not deployed (404), never an error block on the memory itself.
 */
export function LinkedCardsSection({ publicId, title }: { publicId: string; title: string }) {
  const { t, tc } = useI18n();
  const linked = useLinkedTags(publicId);
  const invite = useCreateLinkInvite(publicId);

  if (linked.error instanceof AppError && (linked.error.kind === 'not_found' || linked.error.kind === 'forbidden')) return null;

  const cards = linked.data ?? [];

  async function shareInvite() {
    haptics.light();
    try {
      const created = await invite.mutateAsync({});
      await Share.share({
        message: t('Te regalé una tarjeta de mi medalla. Encadénala a mi recuerdo «{title}» desde la app Finisher Legacy con este enlace:\n{url}', { title, url: created.url }),
        url: created.url,
      });
    } catch (caught) {
      if (caught instanceof AppError) showToast(caught.message || t('No pudimos crear la invitación. Intenta de nuevo.'));
    }
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <AppText accessibilityRole="header" style={{ fontFamily: fontFamily.heading, fontSize: 20, letterSpacing: -0.2 }}>
          {t('Tarjetas encadenadas')}
        </AppText>
        {cards.length > 0 ? (
          <AppText variant="caption" tone="muted">
            {tc('{count} tarjeta|{count} tarjetas', cards.length)}
          </AppText>
        ) : null}
      </View>

      <View style={{ borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.hairline, overflow: 'hidden' }}>
        {linked.isPending ? (
          <View style={{ padding: spacing.md, gap: spacing.sm }}>
            <Skeleton height={18} width={180} />
            <Skeleton height={14} width={120} />
          </View>
        ) : linked.isError ? (
          <View style={{ padding: spacing.md }}>
            <AppText variant="caption" tone="muted">
              {t('No pudimos cargar tus tarjetas.')}
            </AppText>
          </View>
        ) : cards.length === 0 ? (
          <View style={{ padding: spacing.md, gap: 4 }}>
            <AppText variant="bodyStrong">{t('Una medalla, varias tarjetas')}</AppText>
            <AppText variant="caption" tone="muted">
              {t('Regala tarjetas de esta medalla a tu familia: cada una abre este mismo recuerdo, para siempre.')}
            </AppText>
          </View>
        ) : (
          cards.map((card, index) => <CardRow key={`${card.serial_masked ?? ''}-${index}`} card={card} index={index} />)
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <AppButton label={t('Invitar a alguien')} icon={UserPlus} variant="secondary" size="md" fullWidth={false} style={{ flex: 1 }} loading={invite.isPending} onPress={() => void shareInvite()} />
        <AppButton label={t('Otra tarjeta')} icon={Plus} variant="ghost" size="md" fullWidth={false} style={{ flex: 1 }} onPress={() => router.push('/activate' as Href)} />
      </View>
    </View>
  );
}

function CardRow({ card, index }: { card: LinkedTag; index: number }) {
  const { t } = useI18n();
  const holder = card.holder_name?.trim();
  const lastTap = day(card.last_tap_at);
  const since = day(card.linked_at);
  return (
    <Animated.View
      entering={FadeInDown.delay(50 * index).springify().damping(20)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderTopWidth: index > 0 ? 1 : 0, borderTopColor: colors.hairline }}>
      <View style={{ width: 36, height: 36, borderRadius: 10, borderCurve: 'continuous', backgroundColor: colors.goldWash, alignItems: 'center', justifyContent: 'center' }}>
        <CreditCard size={18} color={colors.accent} strokeWidth={1.9} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {holder ? t('Tarjeta de {holder}', { holder }) : t('Tarjeta {serial}', { serial: shortSerial(card.serial_masked) ?? '' })}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {[holder ? shortSerial(card.serial_masked) : null, lastTap ? t('Último toque: {date}', { date: lastTap }) : since ? t('Desde {date}', { date: since }) : null].filter(Boolean).join(' · ')}
        </AppText>
      </View>
    </Animated.View>
  );
}
