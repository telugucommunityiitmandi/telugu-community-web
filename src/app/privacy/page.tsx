import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { site } from "@/config/site";

export default function PrivacyPage() {
  return (
    <main className="mx-auto grid w-full max-w-4xl gap-8 px-5 py-12 sm:px-8 sm:py-16">
      <PageHeader
        eyebrow="Privacy"
        title="Your information, handled carefully."
        description="A plain-language summary of information used by the Telugu Samithi website."
      />

      <section className="grid gap-3">
        <h2 className="serif text-2xl font-semibold">Information we store</h2>
        <p className="leading-7 text-muted">
          When you use signed-in features, we store your name and IIT Mandi institute email from Google,
          your batch and programme details, event registrations, and choices such as volunteering or
          joining the community.
        </p>
      </section>

      <section className="grid gap-3">
        <h2 className="serif text-2xl font-semibold">Sign-in and sessions</h2>
        <p className="leading-7 text-muted">
          Sign-in uses Google. Your signed-in session is maintained with cookies. Role and
          committee membership are looked up from our database and are not stored in your session cookie.
          Better Auth IP tracking is disabled, so we do not store IP addresses in session records.
        </p>
      </section>

      <section className="grid gap-3">
        <h2 className="serif text-2xl font-semibold">Anonymous complaints</h2>
        <p className="leading-7 text-muted">
          Our database stores no user ID, session or IP with an anonymous complaint; only a date is
          stored. Cloudflare Turnstile’s verification check and our hosting provider may see your
          connection, and the hosting provider may keep standard server logs that we do not control.
        </p>
      </section>

      <section className="grid gap-3">
        <h2 className="serif text-2xl font-semibold">Questions or removal requests</h2>
        <p className="leading-7 text-muted">
          To ask a question or request removal of your information, contact the club through Instagram.
        </p>
        <a
          className="min-h-11 w-fit content-center font-semibold text-accent underline underline-offset-4"
          href={site.urls.instagram}
          target="_blank"
          rel="noopener noreferrer"
        >
          Contact Telugu Samithi on Instagram
        </a>
      </section>

      <Link className="btn bo w-fit" href="/">
        Back to home
      </Link>
    </main>
  );
}
