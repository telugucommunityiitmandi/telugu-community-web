import Link from "next/link";
import Muggu from "@/components/ui/Muggu";

export default function FreshersBand() {
  return (
    <section className="surface-inverse relative isolate overflow-hidden bg-accent px-5 py-20 text-on-inverse sm:px-8 sm:py-28 lg:px-12">
      <Muggu className="pointer-events-none absolute -right-12 -top-12 w-96 max-w-full text-on-inverse/10" />
      <div className="relative mx-auto max-w-7xl">
        <div className="max-w-3xl">
          <p className="eb-inverse">For incoming students and families</p>
          <h2 className="serif mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
            Parents of Telangana and Andhra Pradesh: your child won&apos;t be
            alone up here.
          </h2>
          <p className="mt-5 max-w-2xl leading-7">
            Find practical notes for reaching Kamand, settling into hostel
            life, and making this mountain campus feel familiar.
          </p>
          <Link className="btn bi mt-8 w-fit" href="/community/freshers-guide">
            Read the Freshers&apos; Guide →
          </Link>
        </div>
      </div>
    </section>
  );
}
