import { Check, Lock, ShieldCheck, ShoppingBag } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { GoldGlow } from '@/components/brand/gold-glow';
import { Skeleton } from '@/components/skeleton';
import { useI18n } from '@/i18n';
import type { PaymentPhase } from '@/payments/payment-flow';
import { colors, fontFamily, radius, shadows, spacing } from '@/theme/tokens';
import type { CartItem } from '@/types/models';
import { formatMoney } from '@/utils/money';

import { CartItemThumb } from './cart-item-thumb';

/** Which of the three visible steps a busy phase belongs to. */
export function progressStep(phase: PaymentPhase): 0 | 1 | 2 {
  if (phase === 'creating_order') return 0;
  if (phase === 'confirming') return 2;
  return 1;
}

// ---------------------------------------------------------------------------
// Pulsing medallion
// ---------------------------------------------------------------------------

function PulseRing({ progress, size }: { progress: SharedValue<number>; size: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.55, 0]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, 1.55]) }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: colors.gold }, style]}
    />
  );
}

/** Gold medallion with two staggered rings breathing outwards (static under Reduce Motion). */
function PaymentMedallion({ phase, size = 104 }: { phase: PaymentPhase; size?: number }) {
  const reduceMotion = useReducedMotion();
  const ringA = useSharedValue(0);
  const ringB = useSharedValue(0);
  const breathe = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
    ringA.value = loop;
    ringB.value = withDelay(900, withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false));
    breathe.value = withRepeat(withSequence(withTiming(1.04, { duration: 900 }), withTiming(1, { duration: 900 })), -1, false);
    return () => {
      cancelAnimation(ringA);
      cancelAnimation(ringB);
      cancelAnimation(breathe);
    };
  }, [reduceMotion, ringA, ringB, breathe]);

  const coreStyle = useAnimatedStyle(() => ({ transform: [{ scale: breathe.value }] }));
  const Icon = phase === 'confirming' ? ShieldCheck : Lock;

  return (
    <View style={{ width: size * 1.7, height: size * 1.7, alignItems: 'center', justifyContent: 'center' }}>
      <GoldGlow size={size * 1.6} intensity={0.8} style={{ position: 'absolute' }} />
      {!reduceMotion ? (
        <>
          <PulseRing progress={ringA} size={size} />
          <PulseRing progress={ringB} size={size} />
        </>
      ) : null}
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
            ...shadows.soft,
          },
          coreStyle,
        ]}>
        <View style={{ position: 'absolute', width: size - 18, height: size - 18, borderRadius: (size - 18) / 2, backgroundColor: colors.goldWash }} />
        <Animated.View key={phase === 'confirming' ? 'shield' : 'lock'} entering={reduceMotion ? undefined : FadeIn.duration(220)}>
          <Icon size={size * 0.36} color={colors.accent} strokeWidth={1.6} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Steps: Creando pedido → Pago seguro → Confirmando
// ---------------------------------------------------------------------------

function StepDot({ state }: { state: 'done' | 'current' | 'upcoming' }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const scale = useSharedValue(state === 'upcoming' ? 0.9 : 1);

  useEffect(() => {
    scale.value = reduceMotion ? 1 : withSpring(state === 'upcoming' ? 0.9 : 1, { damping: 14, stiffness: 220 });
    if (state === 'current' && !reduceMotion) {
      pulse.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(pulse);
      pulse.value = 0;
    }
    return () => cancelAnimation(pulse);
  }, [state, reduceMotion, pulse, scale]);

  const halo = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.5, 0]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.9]) }],
  }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const filled = state !== 'upcoming';
  return (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      {state === 'current' ? (
        <Animated.View style={[{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: colors.gold }, halo]} />
      ) : null}
      <Animated.View
        style={[
          {
            width: 24,
            height: 24,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: filled ? colors.gold : colors.card,
            borderWidth: filled ? 0 : 1.5,
            borderColor: colors.border,
          },
          dot,
        ]}>
        {state === 'done' ? <Check size={13} color={colors.onGold} strokeWidth={3} /> : state === 'current' ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.onGold }} /> : null}
      </Animated.View>
    </View>
  );
}

function StepConnector({ filled }: { filled: boolean }) {
  const reduceMotion = useReducedMotion();
  const fill = useSharedValue(filled ? 1 : 0);
  useEffect(() => {
    fill.value = reduceMotion ? (filled ? 1 : 0) : withTiming(filled ? 1 : 0, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [filled, reduceMotion, fill]);
  const style = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <View style={{ flex: 1, height: 2, borderRadius: 1, backgroundColor: colors.hairline, marginTop: 11, marginHorizontal: -6, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 2, backgroundColor: colors.gold }, style]} />
    </View>
  );
}

export function PaymentSteps({ current }: { current: 0 | 1 | 2 }) {
  const { t } = useI18n();
  const labels = [t('Creando pedido'), t('Pago seguro'), t('Confirmando')];
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('Paso {step} de {total}: {label}', { step: current + 1, total: 3, label: labels[current] })}
      accessibilityValue={{ min: 1, max: 3, now: current + 1 }}
      style={{ flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch', maxWidth: 360, width: '100%' }}>
      {labels.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
        return (
          <View key={label} style={{ flexDirection: 'row', flex: index === 0 ? 0 : 1, alignItems: 'flex-start' }}>
            {index > 0 ? <StepConnector filled={index <= current} /> : null}
            <View style={{ alignItems: 'center', width: 84, gap: 6 }}>
              <StepDot state={state} />
              <AppText
                numberOfLines={2}
                style={{
                  fontFamily: state === 'current' ? fontFamily.semibold : fontFamily.medium,
                  fontSize: 12,
                  lineHeight: 16,
                  textAlign: 'center',
                  color: state === 'upcoming' ? colors.subtle : colors.foreground,
                }}>
                {label}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Receipt (real lines when known, a shimmering skeleton otherwise)
// ---------------------------------------------------------------------------

export function ReceiptPreview({ items, total, currency }: { items: CartItem[] | null; total: number | null; currency: string | null }) {
  const { t } = useI18n();
  const shown = items?.slice(0, 3) ?? null;
  const more = items && items.length > 3 ? items.length - 3 : 0;

  return (
    <View
      style={{
        alignSelf: 'stretch',
        maxWidth: 420,
        width: '100%',
        padding: spacing.md,
        gap: spacing.sm,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.hairline,
      }}>
      <AppText variant="eyebrow" tone="subtle">
        {t('Resumen')}
      </AppText>
      {shown
        ? shown.map((item) => (
            <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <CartItemThumb item={item} width={36} height={42} radius={9} />
              <AppText variant="caption" tone="muted" style={{ width: 26 }}>
                {item.quantity}×
              </AppText>
              <AppText variant="caption" numberOfLines={1} style={{ flex: 1 }}>
                {item.product_name}
              </AppText>
              <AppText variant="caption" tone="muted">
                {formatMoney(item.line_total_minor, item.currency)}
              </AppText>
            </View>
          ))
        : [0, 1].map((row) => (
            <View key={row} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Skeleton width={36} height={42} radius={9} />
              <View style={{ flex: 1, gap: 6 }}>
                <Skeleton width="70%" height={12} />
                <Skeleton width="35%" height={10} />
              </View>
              <Skeleton width={56} height={12} />
            </View>
          ))}
      {more > 0 ? (
        <AppText variant="caption" tone="subtle">
          {t('+{count} más', { count: more })}
        </AppText>
      ) : null}
      <View style={{ height: 1, backgroundColor: colors.hairline }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 15 }}>{t('Total')}</AppText>
        {total !== null && currency ? (
          <AppText style={{ fontFamily: fontFamily.heading, fontSize: 17 }}>{formatMoney(total, currency)}</AppText>
        ) : (
          <Skeleton width={84} height={16} />
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Full in-progress view
// ---------------------------------------------------------------------------

interface PaymentProgressProps {
  phase: PaymentPhase;
  title: string;
  message: string;
  items: CartItem[] | null;
  total: number | null;
  currency: string | null;
  compact?: boolean;
}

export function PaymentProgress({ phase, title, message, items, total, currency, compact = false }: PaymentProgressProps) {
  const reduceMotion = useReducedMotion();
  return (
    <View style={{ alignItems: 'center', gap: compact ? spacing.md : spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg }}>
      <PaymentMedallion phase={phase} size={compact ? 84 : 104} />
      <PaymentSteps current={progressStep(phase)} />
      <Animated.View key={phase} entering={reduceMotion ? undefined : FadeInDown.duration(260)} style={{ alignItems: 'center', gap: spacing.xxs, alignSelf: 'stretch' }}>
        <AppText variant="subtitle" align="center" accessibilityLiveRegion="polite" accessibilityRole="header">
          {title}
        </AppText>
        {message ? (
          <AppText variant="body" tone="muted" align="center" style={{ maxWidth: 320 }}>
            {message}
          </AppText>
        ) : null}
      </Animated.View>
      <ReceiptPreview items={items} total={total} currency={currency} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Success burst: spring check + gold glow + ring burst + confetti
// ---------------------------------------------------------------------------

const CONFETTI = Array.from({ length: 14 }, (_, index) => ({
  angle: (index / 14) * Math.PI * 2 + (index % 2 ? 0.18 : 0),
  distance: 78 + (index % 3) * 18,
  size: index % 3 === 0 ? 8 : 6,
  color: [colors.gold, colors.accent, colors.goldSoft][index % 3],
  square: index % 4 === 1,
}));

function ConfettiPiece({ progress, angle, distance, size, color, square }: (typeof CONFETTI)[number] & { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.15, 0.75, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(angle) * distance * p },
        { translateY: Math.sin(angle) * distance * p + 18 * p * p },
        { rotate: `${p * 220}deg` },
        { scale: interpolate(p, [0, 0.3, 1], [0.4, 1, 0.7]) },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: square ? size : size * 1.6, borderRadius: square ? 2 : size / 2, backgroundColor: color }, style]} />;
}

export function SuccessBurst({ size = 92 }: { size?: number }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 0.3);
  const check = useSharedValue(reduceMotion ? 1 : 0);
  const ring = useSharedValue(0);
  const confetti = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    scale.value = withSpring(1, { damping: 11, stiffness: 170, mass: 0.8 });
    check.value = withDelay(160, withSpring(1, { damping: 12, stiffness: 220 }));
    ring.value = withDelay(120, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    confetti.value = withDelay(140, withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }));
  }, [reduceMotion, scale, check, ring, confetti]);

  const badge = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const icon = useAnimatedStyle(() => ({ opacity: check.value, transform: [{ scale: interpolate(check.value, [0, 1], [0.4, 1]) }] }));
  const ringA = useAnimatedStyle(() => ({ opacity: interpolate(ring.value, [0, 1], [0.6, 0]), transform: [{ scale: interpolate(ring.value, [0, 1], [1, 2.1]) }] }));
  const ringB = useAnimatedStyle(() => ({ opacity: interpolate(ring.value, [0, 0.2, 1], [0, 0.45, 0]), transform: [{ scale: interpolate(ring.value, [0, 1], [1, 1.6]) }] }));

  return (
    <View style={{ width: size * 2.4, height: size * 2.4, alignItems: 'center', justifyContent: 'center' }}>
      <GoldGlow size={size * 2.2} style={{ position: 'absolute' }} />
      {!reduceMotion ? (
        <>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: colors.gold }, ringA]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: colors.accent }, ringB]} />
          {CONFETTI.map((piece, index) => (
            <ConfettiPiece key={index} progress={confetti} {...piece} />
          ))}
        </>
      ) : null}
      <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gold, ...shadows.soft }, badge]}>
        <Animated.View style={icon}>
          <Check size={size * 0.46} color={colors.onGold} strokeWidth={2.6} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** A row of the purchased lines' thumbnails (max 4, then "+n"). */
export function PurchasedThumbs({ items }: { items: CartItem[] }) {
  const reduceMotion = useReducedMotion();
  const shown = items.slice(0, 4);
  const more = items.length - shown.length;
  if (items.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {shown.map((item, index) => (
        <Animated.View key={item.id} entering={reduceMotion ? undefined : FadeInDown.delay(320 + index * 70).springify().damping(18)} style={{ borderRadius: 12, ...shadows.soft }}>
          <CartItemThumb item={item} width={52} height={60} radius={12} />
        </Animated.View>
      ))}
      {more > 0 ? (
        <View style={{ width: 52, height: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted }}>
          <AppText variant="caption" tone="muted">
            +{more}
          </AppText>
        </View>
      ) : null}
      {shown.length === 0 ? <ShoppingBag size={24} color={colors.accent} /> : null}
    </View>
  );
}
