import type { Metadata } from "next";
import FixedHero from "@/components/layout/fixed-hero";

export const metadata: Metadata = {
  title: "About | DJ Mr. Jay Mixtapes",
  description:
    "Discover DJ Mr. Jay's free, exclusive mixes spanning genres and eras.",
};

export default function AboutPage() {
  return (
    <div>
      <FixedHero
        image="/djmrjay-hero-2.jpg"
        mobileImage="/djmrjay-hero-2-vert.jpg"
        className="about-hero dark flex items-end"
      >
        <div>
          <h1 className="text-4xl font-black tracking-tight text-foreground md:text-6xl">
            About DJ Mr. Jay
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            The Incredible.
          </p>
        </div>
      </FixedHero>
      <section className="relative z-10 w-full border-t border-border bg-background">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 text-base leading-relaxed text-foreground/90 md:py-16 md:text-lg">
          <p>
            After years of reading the crowd and a lifetime of music in my head,
            I now create exclusive mixes for everyone to enjoy, completely free.
            No tickets or cover charge, just seamless sets spanning genres and
            eras. Tune in, turn it up, and enjoy the groove.
          </p>
          <p>
            If a mix moves you, spread the vibe with the share buttons. Tips are
            always appreciated via{" "}
            <a
              href="https://www.paypal.com/myaccount/transfer/homepage"
              className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              PayPal
            </a>{" "}
            (djmrjay@gmail.com) or M-Pesa (
            <a
              href="https://wa.me/djmrjay"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Request
            </a>{" "}
            number).
          </p>
          <p>
            Need a special set? Just holla and we can make it happen. Enjoy!
          </p>
        </div>
      </section>
    </div>
  );
}
