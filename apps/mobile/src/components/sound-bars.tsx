import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

const BAR_COUNT = 4;
const IDLE_SCALE = 0.2;
const MIN_SCALE = 0.25;
const MAX_SCALE = 1;
const MIN_TICK_MS = 45;
const MAX_TICK_MS = 110;

export function SoundBars({
  isPlaying,
  color = "#ffffff",
  height = 16,
  scale = 1,
}: {
  isPlaying: boolean;
  color?: string;
  height?: number;
  scale?: number;
}) {
  const values = useRef(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(IDLE_SCALE)),
  ).current;
  const barHeight = height * scale;

  useEffect(() => {
    if (!isPlaying) {
      values.forEach((value) => value.setValue(IDLE_SCALE));
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    const tick = (value: Animated.Value) => {
      value.setValue(MIN_SCALE + Math.random() * (MAX_SCALE - MIN_SCALE));
      timers.push(
        setTimeout(
          () => tick(value),
          MIN_TICK_MS + Math.random() * (MAX_TICK_MS - MIN_TICK_MS),
        ),
      );
    };

    values.forEach((value) => {
      timers.push(setTimeout(() => tick(value), Math.random() * MAX_TICK_MS));
    });

    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [isPlaying, values]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.row, { gap: 2 * scale, height: barHeight }]}
    >
      {values.map((value, index) => (
        <Animated.View
          key={index}
          style={{
            backgroundColor: color,
            borderRadius: 2,
            width: 2 * scale,
            height: value.interpolate({
              inputRange: [0, 1],
              outputRange: [0, barHeight],
            }),
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
});
