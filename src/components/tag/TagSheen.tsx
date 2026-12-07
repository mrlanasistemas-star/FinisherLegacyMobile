import { memo } from 'react';
import Animated, { interpolate, useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { TagMetal } from '@/features/commerce/tag-design';

import { BODY, INNER_PATH, LOOP, OUTER_PATH, PAD, VIEW_W } from './tag-art';
import type { TagGeometry } from './tag-geometry';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const BAND = 26;

/**
 * Specular light sweeping across the polished rim (strong) and the print
 * (faint). Only the band's `x` animates — one native prop per layer, on the
 * UI thread — so it stays smooth on mid-range Android. `progress` −1…1
 * comes from a timeline or from the device tilt.
 */
export const TagSheen = memo(function TagSheen({ progress, g, metal }: { progress: SharedValue<number>; g: TagGeometry; metal: TagMetal }) {
  const rimProps = useAnimatedProps(() => ({ x: interpolate(progress.value, [-1, 1], [-BAND - 30, VIEW_W + 30]) }));
  const faceProps = useAnimatedProps(() => ({ x: interpolate(progress.value, [-1, 1], [-BAND - 50, VIEW_W + 10]) }));
  const tone = metal === 'silver' ? '#FFFFFF' : '#FFF1E6';
  return (
    <Svg
      width={g.width}
      height={g.height + PAD * g.u}
      viewBox={`0 0 ${VIEW_W} ${LOOP + BODY + PAD}`}
      style={{ position: 'absolute', top: 0, left: 0 }}
      pointerEvents="none">
      <Defs>
        <LinearGradient id="fl-sheen" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={tone} stopOpacity={0} />
          <Stop offset="0.5" stopColor={tone} stopOpacity={1} />
          <Stop offset="1" stopColor={tone} stopOpacity={0} />
        </LinearGradient>
        <ClipPath id="fl-sheen-rim">
          <Path d={`${OUTER_PATH} ${INNER_PATH}`} clipRule="evenodd" />
        </ClipPath>
        <ClipPath id="fl-sheen-face">
          <Path d={INNER_PATH} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#fl-sheen-rim)">
        <G transform={`rotate(22 ${VIEW_W / 2} ${LOOP + BODY / 2})`}>
          <AnimatedRect animatedProps={rimProps} y={LOOP - 60} width={BAND} height={BODY + 120} fill="url(#fl-sheen)" opacity={0.95} />
        </G>
      </G>
      <G clipPath="url(#fl-sheen-face)">
        <G transform={`rotate(22 ${VIEW_W / 2} ${LOOP + BODY / 2})`}>
          <AnimatedRect animatedProps={faceProps} y={LOOP - 60} width={BAND * 1.6} height={BODY + 120} fill="url(#fl-sheen)" opacity={0.13} />
        </G>
      </G>
    </Svg>
  );
});
