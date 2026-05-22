import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Radius, Spacing } from '../../constants/theme';

interface Props {
  colors: any;
}

export function TypingIndicator({ colors }: Props) {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: -6, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
        ])
      );

    const a1 = animate(dot1, 0);
    const a2 = animate(dot2, 150);
    const a3 = animate(dot3, 300);

    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, []);

  const s = styles(colors);

  return (
    <View style={s.container}>
      <View style={[s.bubble, { backgroundColor: colors.incomingBubble }]}>
        {[dot1, dot2, dot3].map((dot, i) => (
          <Animated.View
            key={i}
            style={[s.dot, { backgroundColor: colors.textMuted, transform: [{ translateY: dot }] }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
    bubble: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
      borderRadius: Radius.lg, alignSelf: 'flex-start', borderBottomLeftRadius: 4,
    },
    dot: { width: 8, height: 8, borderRadius: 4 },
  });
