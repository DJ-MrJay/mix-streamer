import MixDetailPage, {
  generateMixDetailMetadata,
} from "@/components/mix/mix-detail-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return generateMixDetailMetadata({ slug, mediaType: "video" });
}

export default async function VideoMixPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ autoplay?: string | string[] }>;
}) {
  const [{ slug }, { autoplay }] = await Promise.all([params, searchParams]);
  return (
    <MixDetailPage
      slug={slug}
      mediaType="video"
      autoPlayVideo={autoplay === "1"}
    />
  );
}
