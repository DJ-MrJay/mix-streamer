import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About | DJ Mr. Jay Mixtapes",
  description: "About DJ Mr. Jay Mixtapes.",
};

export default function AboutPage() {
  return (
    <div>
      <section className="home-hero dark relative overflow-hidden bg-background">
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-transparent" />
        <div className="home-hero-inner relative mx-auto flex max-w-7xl items-end px-4 pt-8 pb-10 md:pb-12">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
              The Incredible
            </p>
            <h1 className="text-4xl font-black tracking-tight text-foreground md:text-6xl">
              About DJ Mr. Jay
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              More about DJ Mr. Jay and the story behind the mixes is coming
              soon.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
