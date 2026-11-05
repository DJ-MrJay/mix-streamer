import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DMCA & Copyright Policy | DJ Mr. Jay Mixtapes",
  description:
    "How to report copyright concerns about mixes and other content on DJ Mr. Jay Mixtapes.",
};

export default function DmcaPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 md:py-16">
      <header className="mb-10 space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
          DJ Mr. Jay Mixtapes
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          DMCA &amp; Copyright Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: November 5, 2026
        </p>
        <p className="leading-relaxed text-muted-foreground">
          DJ Mr. Jay Mixtapes respects intellectual property rights. This
          non-monetized mixtape platform provides mixes for listening and does
          not invite public uploads. If you believe material available through
          this site infringes your copyright, you can send a notice using the
          contact information below.
        </p>
      </header>

      <div className="space-y-8 leading-7 text-foreground/90">
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Sending a copyright notice</h2>
          <p>
            A copyright owner or an authorized representative may submit a
            notice of claimed infringement. To help us identify and assess the
            claim, include the following information:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-medium">
            <li>
              Your physical or electronic signature, or the signature of a
              person authorized to act for the copyright owner.
            </li>
            <li>
              Identification of the copyrighted work you believe has been
              infringed. If a notice concerns multiple works, provide a
              representative list.
            </li>
            <li>
              Identification of the material you believe is infringing and
              information sufficient for us to locate it. Include the exact page
              URL and mix title where possible.
            </li>
            <li>
              Information that allows us to contact you, such as your name,
              mailing address, telephone number, and email address if available.
            </li>
            <li>
              A statement that you have a good-faith belief that the disputed
              use is not authorized by the copyright owner, its agent, or the
              law.
            </li>
            <li>
              A statement that the information in your notice is accurate and,
              under penalty of perjury, that you are the copyright owner or
              authorized to act on the owner&apos;s behalf.
            </li>
          </ol>
          <p>
            These items reflect the notice information described in 17 U.S.C. §
            512(c)(3) for DMCA notices. Consider getting independent legal
            advice if you are unsure whether your work is protected or whether
            the use is authorized.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Where to send a notice</h2>
          <p>
            Send your notice to DJ Mr. Jay via{" "}
            <a
              href="https://wa.me/djmrjay"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              WhatsApp
            </a>
            . Begin your message with “Copyright notice” and include the
            information listed above. Do not send passwords or unrelated
            sensitive information. This contact route is for copyright
            inquiries; it is not a representation that a separately designated
            statutory agent has been registered.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Review and action</h2>
          <p>
            We will review notices that provide enough information to identify
            the material and understand the claim. Depending on the
            circumstances and applicable law, we may remove or disable access to
            material while a claim is reviewed. We may request additional
            information where needed. A notice may be shared with the person who
            supplied or is responsible for the material when appropriate to
            address the claim.
          </p>
          <p>
            Submitting a notice does not guarantee removal. Knowingly making
            material misrepresentations about infringement or a takedown may
            have legal consequences, including under 17 U.S.C. § 512(f).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            If material was removed by mistake
          </h2>
          <p>
            If access to material is disabled following a copyright notice and
            you believe this was the result of a mistake or misidentification,
            you may contact us via the same WhatsApp link and explain why you
            believe the action was incorrect. Where applicable, a formal DMCA
            counter-notification under 17 U.S.C. § 512(g)(3) generally requires
            your physical or electronic signature; identification of the removed
            material and its former location; a statement under penalty of
            perjury that you have a good-faith belief the material was removed
            or disabled by mistake or misidentification; and your name, address,
            telephone number, consent to the applicable federal district court
            jurisdiction, and agreement to accept service of process from the
            original notifier or their agent.
          </p>
          <p>
            A counter-notification can have legal consequences and may be
            forwarded to the original notifier. Consider obtaining legal advice
            before submitting one. Nothing on this page promises restoration
            within a particular period or overrides the procedures required by
            applicable law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">
            Repeat claims and policy changes
          </h2>
          <p>
            We may take appropriate action when there are repeated, valid
            infringement claims involving the same person or material. This site
            has no public listener upload or comment feature, so this policy is
            focused on mixes and other content made available through the
            service.
          </p>
          <p>
            This policy may be updated as the site or applicable requirements
            change. The latest version and its update date will be posted on
            this page.
          </p>
        </section>
      </div>
    </article>
  );
}
