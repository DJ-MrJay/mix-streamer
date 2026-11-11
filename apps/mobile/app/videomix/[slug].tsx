import { useLocalSearchParams } from "expo-router";

import { MixDetailScreen } from "@/screens/mix-detail-screen";

export default function VideoMixRoute() {
  const { slug, autoplay } = useLocalSearchParams<{
    slug?: string;
    autoplay?: string;
  }>();

  return (
    <MixDetailScreen
      autoPlay={autoplay === "1"}
      mediaType="video"
      slug={slug ?? ""}
    />
  );
}
