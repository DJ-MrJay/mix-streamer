import { useLocalSearchParams } from "expo-router";

import { MixDetailScreen } from "@/screens/mix-detail-screen";

export default function VideoMixRoute() {
  const { slug } = useLocalSearchParams<{ slug?: string }>();

  return <MixDetailScreen mediaType="video" slug={slug ?? ""} />;
}
