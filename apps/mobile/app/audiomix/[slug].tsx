import { useLocalSearchParams } from "expo-router";

import { MixDetailScreen } from "@/screens/mix-detail-screen";

export default function AudioMixRoute() {
  const { slug } = useLocalSearchParams<{ slug?: string }>();

  return <MixDetailScreen mediaType="audio" slug={slug ?? ""} />;
}
