import { useRef, type ReactNode } from 'react';
import { Platform, ScrollView, View, type ScrollViewProps } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useKeyboardInset, useRevealFocusedInput } from '@/hooks/use-keyboard-inset';

/**
 * ScrollView for forms on edge-to-edge Android, where the window no longer
 * resizes for the keyboard: the scroll area shrinks by the keyboard height
 * (animated spacer below it) and scrolls the focused field into view, so a
 * field near the bottom (notes, address…) never ends up hidden behind the
 * keyboard.
 */
export function KeyboardAwareScrollView({ children, ...props }: ScrollViewProps & { children: ReactNode }) {
  const scrollRef = useRef<ScrollView>(null);
  const onScroll = useRevealFocusedInput(scrollRef);
  const keyboard = useKeyboardInset();
  const spacerStyle = useAnimatedStyle(() => ({ height: Math.max(0, keyboard.value) }));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        {...props}>
        {children}
      </ScrollView>
      <Animated.View style={spacerStyle} />
    </View>
  );
}
