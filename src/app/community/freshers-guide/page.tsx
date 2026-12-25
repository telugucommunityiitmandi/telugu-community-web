import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import FreshersGuideClient from "@/components/community/FreshersGuideClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { getFreshersGuide } from "@/lib/data";

export default async function FreshersGuidePage() {
  const sections = await getFreshersGuide();

  return (
    <main>
      <section className="bg-bg px-5 pb-8 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            eyebrow="A practical guide to campus life"
            title="A warm welcome to Kamand."
            description="For incoming IIT Mandi students and parents from Telangana and Andhra Pradesh: a few helpful notes for the journey and your first weeks on campus."
          />
        </div>
      </section>

      <section className="bg-bg px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <FreshersGuideClient sections={sections} />
        </div>
      </section>

      <section className="border-y border-border bg-surface px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="eb">Meet your people</p>
            <h2 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
              There are Telugu seniors ready to welcome you.
            </h2>
            <p className="cm mt-3 leading-7">
              Meet the current cohort representatives and find a friendly first
              point of contact.
            </p>
          </div>
          <Link className="btn bp shrink-0" href="/about#team">
            Meet the Team <ArrowUpRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}
