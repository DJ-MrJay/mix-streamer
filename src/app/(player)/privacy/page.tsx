import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | DJ Mr. Jay Mixtapes",
  description:
    "How DJ Mr. Jay Mixtapes handles information when you use the site.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 md:py-16">
      <header className="mb-10 space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
          DJ Mr. Jay Mixtapes
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: November 5, 2026
        </p>
        <p className="leading-relaxed text-muted-foreground">
          This notice describes information handled by this website when you
          browse the mix catalogue or stream media. The site does not require a
          listener account to browse or listen.
        </p>
      </header>

      <div className="space-y-8 leading-7 text-foreground/90">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            1. Information stored in your browser
          </h2>
          <p>
            The site uses browser local storage for preferences and playback
            continuity. This can include your selected light or dark theme,
            mix-list display and sorting preferences, the mix currently in the
            player, and audio or video playback positions. These values remain
            in your browser unless cleared there; clearing them may reset those
            preferences or playback positions.
          </p>
          <p>
            The site does not currently configure advertising cookies or an
            analytics service. The administrative sign-in area uses
            authentication provided by Supabase and may use session cookies for
            that purpose; listeners do not need to sign in.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">2. Service providers</h2>
          <p>
            Mix catalogue information is provided using Supabase, and audio and
            video are delivered from Google Drive through the site&apos;s
            streaming service. These providers process requests as needed to
            provide their services. As with other internet services, providers
            and hosting infrastructure may handle technical connection or
            request information under their own practices and policies. This
            site does not control their independent processing.
          </p>
          <p>
            If you follow an external link, such as the WhatsApp contact link,
            that service receives your request directly and its own privacy
            policy applies. No information is sent to WhatsApp merely by viewing
            this page.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">3. How information is used</h2>
          <p>
            Browser-stored values support site preferences and playback
            continuity. Requests to the catalogue and media services are used to
            display mixes and stream the selected media. Information entered
            into the separate administrative sign-in area is used by its
            authentication service to process sign-in.
          </p>
          <p>
            The public site has no listener profile, advertising feature, or
            user-posting feature. This notice does not promise a particular
            retention period for technical records held by service providers;
            their policies govern those records.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">4. Your choices</h2>
          <p>
            You can change the theme and mix-list preferences in the site, or
            clear local storage through your browser settings. Disabling browser
            storage may limit preference and playback-resume features. You can
            choose not to open external links.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            5. Children and sensitive information
          </h2>
          <p>
            The public site is intended for mature audiences only and is not to
            be shared with minors. Music featured on the site includes explicit
            versions; clean and radio versions are not the DJ's first choice.
            The site does not ask listeners to submit personal or sensitive
            information. Please do not send sensitive information through a
            contact channel unless necessary to your request.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">6. Changes and contact</h2>
          <p>
            This policy may be updated as the site changes. The current version
            and its update date will appear here. For a privacy question,
            contact DJ Mr. Jay through{" "}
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
