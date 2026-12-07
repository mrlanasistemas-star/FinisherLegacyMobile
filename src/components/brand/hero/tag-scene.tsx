import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { Tilt } from './hero-motion';

import { TagRender } from '@/components/tag/TagRender';
import { presetFace } from '@/features/commerce/tag-design';
import { colors } from '@/theme/tokens';

const CYCLE = 4200;
/** The hero piece: Grafito Oro, the design closest to the app's gold. */
const HERO_FACE = presetFace('grafito-oro');

interface TagSceneProps {
  size: number;
  active: boolean;
  tilt: Tilt;
}

/**
 * "Acércalo": the Finisher Legacy Tag (chamfered ≈1:2 PVC card, polished
 * metal rim, carbon print, flat woven strap — TagRender) floating with 3D
 * tilt from the device sensor, a light sweep across the rim and a soft
 * floor shadow that breathes with the float. A minimal phone slides in; when it's close, NFC ripples expand from
 * the tag and the phone screen lights up. One master timeline on the UI
 * thread drives everything; static composition when inactive.
 */
export function TagScene({ size, active, tilt }: TagSceneProps) {
  const t = useSharedValue(active ? 0 : 0.45);
  const float = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      cancelAnimation(t);
      cancelAnimation(float);
      t.value = 0.45;
      float.value = 0;
      return;
    }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: CYCLE, easing: Easing.linear }), -1, false);
    float.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(t);
      cancelAnimation(float);
    };
  }, [active, t, float]);

  const tagW = size * 0.3;
  const tagTotalH = tagW * 2.34;
  const phoneW = size * 0.3;
  const phoneH = phoneW * 2.05;

  const tagStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { translateY: interpolate(float.value, [0, 1], [-6, 6]) },
      { rotateX: `${tilt.rx.value}deg` },
      { rotateY: `${tilt.ry.value - 8}deg` },
      { rotateZ: '-6deg' },
    ],
  }));

  // The rim catches the light as the phone arrives, and follows the tilt.
  const sheen = useDerivedValue(() => interpolate(t.value, [0.18, 0.46], [-1.8, 1.8], Extrapolation.CLAMP) + tilt.ry.value / 14);
  const floorStyle = useAnimatedStyle(() => ({
    opacity: interpolate(float.value, [0, 1], [0.26, 0.16]),
    transform: [{ scaleX: interpolate(float.value, [0, 1], [0.86, 1]) }],
  }));

  // Phone: in (0–0.25), hold near the tag (0.25–0.7), out (0.7–0.9).
  const phoneStyle = useAnimatedStyle(() => {
    const p = interpolate(t.value, [0, 0.25, 0.7, 0.9, 1], [1, 0, 0, 1, 1], Extrapolation.CLAMP);
    return {
      opacity: interpolate(p, [0, 0.8, 1], [1, 1, 0]),
      transform: [{ translateX: p * size * 0.45 }, { rotateZ: `${8 + p * 6}deg` }],
    };
  });
  const screenStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0.28, 0.36, 0.66, 0.74], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {[0, 1, 2].map((i) => (
        <Ripple key={i} t={t} index={i} diameter={tagW * 1.6} />
      ))}

      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: size / 2 + tagTotalH / 2 + 2, left: size / 2 - size * 0.06 - tagW * 0.45, width: tagW * 0.9, height: tagW * 0.12, borderRadius: tagW, backgroundColor: '#2B2418' },
          floorStyle,
        ]}
      />
      <Animated.View style={[{ width: tagW, height: tagTotalH, marginRight: size * 0.12 }, tagStyle]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <TagRender face={HERO_FACE} width={tagW} sheen={sheen} />
        </View>
      </Animated.View>

      <Animated.View
        style={[
          {
            position: 'absolute',
            right: size * 0.06,
            top: size * 0.5 - phoneH * 0.55,
            width: phoneW,
            height: phoneH,
            borderRadius: phoneW * 0.18,
            borderWidth: 2,
            borderColor: colors.foreground,
            backgroundColor: colors.card,
            padding: 4,
          },
          phoneStyle,
        ]}>
        <View style={{ alignSelf: 'center', width: phoneW * 0.3, height: 4, borderRadius: 2, backgroundColor: colors.foreground, marginTop: 2 }} />
        <Animated.View
          style={[
            { flex: 1, marginTop: 6, borderRadius: phoneW * 0.12, backgroundColor: colors.goldWash, alignItems: 'center', justifyContent: 'center' },
            screenStyle,
          ]}>
          <View style={{ width: phoneW * 0.32, height: phoneW * 0.32, borderRadius: phoneW * 0.16, backgroundColor: colors.gold, opacity: 0.85 }} />
          <View style={{ width: phoneW * 0.5, height: 3, borderRadius: 2, backgroundColor: colors.accent, marginTop: 8, opacity: 0.6 }} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Ripple({ t, index, diameter }: { t: SharedValue<number>; index: number; diameter: number }) {
  const style = useAnimatedStyle(() => {
    const start = 0.28 + index * 0.1;
    const p = interpolate(t.value, [start, start + 0.32], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: p <= 0 || p >= 1 ? 0 : interpolate(p, [0, 0.15, 1], [0, 0.55, 0]),
      transform: [{ scale: 0.6 + p * 0.9 }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: diameter, height: diameter, borderRadius: diameter / 2, borderWidth: 1.5, borderColor: colors.gold }, style]}
    />
  );
}
