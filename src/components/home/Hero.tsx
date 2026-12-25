import Link from "next/link";
import Muggu from "@/components/ui/Muggu";
import { Te } from "@/components/ui/Te";
import { site } from "@/config/site";

export default function Hero() {
  return (
    <section className="bg-bg px-5 pb-20 pt-12 sm:px-8 sm:pb-28 sm:pt-16 lg:px-12">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="eb">Kamand Valley · IIT Mandi</p>
          <h1 className="serif mt-5 max-w-3xl text-5xl font-semibold leading-tight tracking-tight sm:text-7xl">
            Home away from home, in the{" "}
            <span className="italic text-accent">Himalayas.</span>
          </h1>
          <Te className="mt-4 text-muted">{site.nameTe}</Te>
          <p className="mt-5 max-w-xl text-lg leading-8 text-muted">
            Find your people, celebrate the traditions you carry, and make a
            home together in the heart of Kamand Valley.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link className="btn bp" href="/events">
              Explore events
            </Link>
            <Link className="btn bo" href="/community/freshers-guide">
              Freshers&apos; Guide
            </Link>
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl">
          <div className="relative isolate aspect-square overflow-hidden bg-linear-to-br from-accent via-dark to-bg text-on-inverse">
            <div className="absolute inset-0 flex items-center justify-center">
              <Muggu className="sp w-full max-w-sm text-gold/60" />
            </div>
            <div className="absolute right-8 top-8 size-16 rounded-full bg-gold" />
            <div className="absolute inset-x-0 bottom-0 bg-dark/80 p-6 sm:p-8">
              <p className="eb-inverse text-sm">{site.name}</p>
              <p className="serif mt-2 text-3xl font-semibold sm:text-4xl">
                Telugu culture, shared at Kamand.
              </p>
            </div>
          </div>
          <div className="mt-4 border border-border bg-surface px-5 py-4">
            <p className="font-semibold">{site.subtitle} · {site.location}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
