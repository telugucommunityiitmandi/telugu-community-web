import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import FreshersGuideClient from "@/components/community/FreshersGuideClient";
import Muggu from "@/components/ui/Muggu";
import { getFreshersGuide } from "@/lib/data";

export default async function FreshersGuidePage() {
  const sections = await getFreshersGuide();

  return (
    <>
      <header className="relative overflow-hidden border-b border-[var(--bd)] bgp px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12">
        <Muggu className="sp pointer-events-none absolute -right-20 -top-20 w-80 text-[var(--gd)] opacity-20 sm:right-8 sm:top-4 sm:w-[25rem]" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="eb">
            <span className="te mr-2 leading-[1.6] tracking-normal">నమస్కారం</span> • A
            practical guide to campus life
          </p>
          <h1 className="serif mt-5 max-w-4xl text-[clamp(2.8rem,7vw,5.8rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            A warm welcome to Kamand.
          </h1>
          <p className="cm mt-5 max-w-2xl text-lg leading-8">
            For incoming IIT Mandi students and parents from Telangana and
            Andhra Pradesh: a few helpful notes for the journey and your first
            weeks on campus.
          </p>
        </div>
      </header>

      <section className="bgp px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <FreshersGuideClient sections={sections} />
        </div>
      </section>

      <section className="bgs border-y border-[var(--bd)] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="eb">మన కుటుంబం • Meet your people</p>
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
    </>
  );
}
