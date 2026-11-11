import { StyleSheet, View } from "react-native";

export function PlayPauseGlyph({
  state,
  size = 16,
  color,
}: {
  state: "play" | "pause";
  size?: number;
  color: string;
}) {
  if (state === "pause") {
    return (
      <View style={[styles.pause, { height: size, width: size }]}>
        <View
          style={{
            width: size * 0.28,
            height: size,
            borderRadius: size * 0.08,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            width: size * 0.28,
            height: size,
            borderRadius: size * 0.08,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }

  return (
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: size / 2,
        borderBottomWidth: size / 2,
        borderLeftWidth: size * 0.82,
        borderTopColor: "transparent",
        borderBottomColor: "transparent",
        borderLeftColor: color,
        marginLeft: size * 0.12,
      }}
    />
  );
}

const styles = StyleSheet.create({
  pause: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
