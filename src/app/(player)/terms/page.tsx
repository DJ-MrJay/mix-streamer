import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use | DJ Mr. Jay Mixtapes",
  description: "Terms for using DJ Mr. Jay Mixtapes.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 md:py-16">
      <header className="mb-10 space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
          DJ Mr. Jay Mixtapes
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Terms of Use
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: November 5, 2026
        </p>
        <p className="leading-relaxed text-muted-foreground">
          These terms explain the basic conditions for visiting and using this
          mix-streaming website. By using the site, you agree to these terms. If
          you do not agree, please do not use the site.
        </p>
      </header>

      <div className="space-y-8 leading-7 text-foreground/90">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">1. About the service</h2>
          <p>
            DJ Mr. Jay Mixtapes provides a public catalogue of audio and video
            mixes for personal listening. The public listening experience is
            offered without a user subscription or payment. Features and
            availability may change over time.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            2. Music and intellectual property
          </h2>
          <p>
            Mixes contain sound recordings, compositions, performances,
            artwork, names, and other material belonging to their
            respective artists, labels, publishers, and other rights holders.
            Those rights remain with their owners. Making a mix available here
            does not transfer ownership or grant rights beyond the limited
            permission to stream it through the site.
          </p>
          <p>
            Unless you have separate permission from the relevant rights
            holders, do not copy, download, reproduce, redistribute, publicly
            perform, sell, or otherwise exploit mixes or other site content.
            Applicable copyright exceptions and rights are not affected by these
            terms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">3. Acceptable use</h2>
          <p>
            Use the site lawfully and do not interfere with its operation. You
            must not attempt to bypass access controls, disrupt the streaming
            service, introduce malicious code, scrape or make excessive
            automated requests, or access administrative areas without
            authorization. The site does not provide a feature for user uploads
            or public comments.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            4. Third-party services and links
          </h2>
          <p>
            The site relies on third-party services to store catalogue
            information and deliver media. It also links to external services,
            including WhatsApp. Those services are operated independently and
            may have their own terms, availability, and privacy practices. Your
            use of them is subject to their terms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            5. Availability and changes
          </h2>
          <p>
            The site and individual mixes may be changed, interrupted, or
            removed. We do not promise uninterrupted availability or that every
            mix will remain accessible. To the extent allowed by applicable law,
            the service is provided as available, without warranties not
            expressly required by law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">6. Responsibility</h2>
          <p>
            You are responsible for how you use the site and for obtaining any
            permissions required for uses beyond personal streaming. Nothing in
            these terms excludes or limits a responsibility that cannot lawfully
            be excluded or limited.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">7. Updates and contact</h2>
          <p>
            These terms may be updated when the service or its requirements
            change. The latest version will be posted on this page with its
            update date. For questions or content-rights concerns, contact DJ
            Mr. Jay through{" "}
            <a
              href="https://wa.me/djmrjay"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              WhatsApp
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
