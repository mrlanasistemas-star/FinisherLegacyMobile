import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, spacing } from '@/theme/tokens';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Loading placeholder with a soft light sweep (UI-thread translateX loop).
 * Reduce Motion: a static warm block — no shimmer.
 */
export function Skeleton({ width = '100%', height = 16, radius: cornerRadius = radius.sm, style }: SkeletonProps) {
  const reduceMotion = useReducedMotion();
  const [measured, setMeasured] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || measured === 0) return;
    progress.value = 0;
    progress.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, false);
    return () => cancelAnimation(progress);
  }, [progress, reduceMotion, measured]);

  const sweepWidth = Math.max(80, measured * 0.6);
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -sweepWidth + progress.value * (measured + sweepWidth * 2) }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(event) => setMeasured(event.nativeEvent.layout.width)}
      style={[{ width, height, borderRadius: cornerRadius, backgroundColor: colors.surfaceMuted, overflow: 'hidden' }, style]}>
      {!reduceMotion && measured > 0 ? (
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: sweepWidth }, sweepStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** A card-shaped skeleton (media block + two text lines) for lists and grids. */
export function SkeletonCard({ mediaHeight = 160, style }: { mediaHeight?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.hairline, overflow: 'hidden' }, style]}>
      <Skeleton height={mediaHeight} radius={0} />
      <View style={{ padding: spacing.md, gap: spacing.xs }}>
        <Skeleton width="70%" height={16} />
        <Skeleton width="40%" height={12} />
      </View>
    </View>
  );
}

/** A list-row skeleton (avatar/icon + two lines). */
export function SkeletonRow({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm }, style]}>
      <Skeleton width={44} height={44} radius={22} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={12} />
      </View>
    </View>
  );
}

const cardFrame: ViewStyle = {
  backgroundColor: colors.card,
  borderRadius: radius.lg,
  borderCurve: 'continuous',
  borderWidth: 1,
  borderColor: colors.hairline,
  overflow: 'hidden',
};

/** Store grid placeholder: `rows` × `columns` image-first tiles (4:5 media + name + price). */
export function SkeletonProductGrid({ rows = 2, columns = 2, gap = spacing.md, style }: { rows?: number; columns?: number; gap?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: spacing.lg }, style]}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row', gap }}>
          {Array.from({ length: columns }, (__, column) => (
            <View key={column} style={{ flex: 1, gap: spacing.xs }}>
              <View style={{ aspectRatio: 4 / 5, borderRadius: 16, overflow: 'hidden' }}>
                <Skeleton height="100%" radius={0} />
              </View>
              <Skeleton width="80%" height={14} />
              <Skeleton width="40%" height={12} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Cart / order line placeholder: product thumbnail + name/details + trailing amount. */
export function SkeletonCartRow({ thumbWidth = 76, thumbHeight = 92, style }: { thumbWidth?: number; thumbHeight?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', gap: spacing.md, padding: spacing.md }, style]}>
      <Skeleton width={thumbWidth} height={thumbHeight} radius={12} />
      <View style={{ flex: 1, justifyContent: 'space-between' }}>
        <View style={{ gap: spacing.xs }}>
          <Skeleton width="75%" height={15} />
          <Skeleton width="45%" height={12} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton width={96} height={32} radius={16} />
          <Skeleton width={64} height={14} />
        </View>
      </View>
    </View>
  );
}

/** "Mis pedidos" row placeholder: order number + date, status pill, total. */
export function SkeletonOrderRow({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[cardFrame, { padding: spacing.md, gap: spacing.sm }, style]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Skeleton width="42%" height={15} />
        <Skeleton width={76} height={22} radius={11} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        <Skeleton width={40} height={48} radius={10} />
        <Skeleton width={40} height={48} radius={10} />
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end', gap: 6 }}>
          <Skeleton width="38%" height={11} />
          <Skeleton width="30%" height={15} />
        </View>
      </View>
    </View>
  );
}

/** Feed post placeholder: author row, media block, caption lines and action bar. */
export function SkeletonFeedCard({ mediaHeight = 240, style }: { mediaHeight?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[cardFrame, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md }}>
        <Skeleton width={40} height={40} radius={20} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton width="45%" height={13} />
          <Skeleton width="25%" height={11} />
        </View>
      </View>
      <Skeleton height={mediaHeight} radius={0} />
      <View style={{ padding: spacing.md, gap: spacing.xs }}>
        <Skeleton width="90%" height={13} />
        <Skeleton width="60%" height={13} />
        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs }}>
          <Skeleton width={52} height={20} radius={10} />
          <Skeleton width={52} height={20} radius={10} />
        </View>
      </View>
    </View>
  );
}

/** A full-width list of `count` placeholders rendered by `render(index)` — a loading screen body. */
export function SkeletonList({ count = 4, gap = spacing.md, render, style }: { count?: number; gap?: number; render: (index: number) => ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{Array.from({ length: count }, (_, index) => <View key={index}>{render(index)}</View>)}</View>;
}
