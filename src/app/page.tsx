import Link from "next/link";
import {
  ArrowUpRight,
  Clock3,
  MapPin,
  Ticket,
} from "lucide-react";
import Muggu from "@/components/ui/Muggu";
import { site } from "@/config/site";
import { getPastMoments, getUpcomingEvents } from "@/lib/data";
import type { MomentItem } from "@/lib/types";

const marqueeItems = [
  "సంక్రాంతి • SANKRANTI",
  "ఉగాది • UGADI",
  "బతుకమ్మ • BATHUKAMMA",
  "MOVIE NIGHTS",
  "FRESHERS' WELCOME",
  "KAMAND VALLEY",
];

const momentArt = [
  {
    background: "linear-gradient(145deg, #d98a1f 0%, #a83226 100%)",
    ink: "#fff4df",
  },
  {
    background: "linear-gradient(145deg, #6f1f17 0%, #c85b39 58%, #e6a14a 100%)",
    ink: "#fff0d6",
  },
  {
    background: "linear-gradient(145deg, #a83226 0%, #d98a1f 100%)",
    ink: "#fff7e9",
  },
  {
    background: "linear-gradient(145deg, #33231b 0%, #87502f 55%, #c9853e 100%)",
    ink: "#fff0d6",
  },
] as const;

const momentGrid = [
  "md:col-span-7",
  "md:col-span-5",
  "md:col-span-5",
  "md:col-span-7",
] as const;

function MountainPoster() {
  return (
    <div className="relative">
      <div className="relative aspect-[4/5] overflow-hidden bg-[linear-gradient(165deg,#A83226_0%,#6f1f17_100%)] text-[#FAF6F0]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_25%,rgb(217_138_31_/_18%),transparent_52%)]" />
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between border-b border-white/25 px-5 py-4 text-[0.62rem] font-semibold uppercase tracking-[0.2em] sm:px-7 sm:text-xs">
          <span className="te tracking-normal">మా గురించి</span>
          <span>{site.coordinates}</span>
        </div>
        <div className="absolute right-[13%] top-[19%] size-16 rounded-full bg-[#D98A1F] shadow-[0_0_55px_rgb(217_138_31_/_35%)] sm:size-20" />
        <Muggu className="sp absolute left-1/2 top-[18%] z-[1] w-[84%] -translate-x-1/2 text-[#D98A1F]/75 sm:w-[78%]" />
        <span className="te absolute bottom-[23%] left-1/2 z-10 -translate-x-1/2 text-[clamp(3.2rem,8vw,6.8rem)] leading-none text-[#FAF6F0]">
          తెలుగు
        </span>
        <svg
          viewBox="0 0 600 260"
          className="absolute inset-x-0 bottom-0 z-[2] h-[43%] w-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 166 82 91l52 47 102-98 92 94 74-70 92 89 58-43 48 39v111H0Z"
            fill="#8f3024"
          />
          <path
            d="m0 188 83-61 63 48 92-77 77 71 81-49 90 61 66-44 48 33v90H0Z"
            fill="#54231d"
          />
          <path
            d="m0 217 104-55 70 33 90-48 83 40 77-30 95 45 81-37v95H0Z"
            fill="#321b17"
          />
        </svg>
        <div className="absolute bottom-5 left-5 z-10 text-[0.62rem] font-medium uppercase tracking-[0.22em] text-white/75 sm:bottom-7 sm:left-7">
          {site.name} <span className="mx-1 text-[#D98A1F]">✦</span> {site.subtitle}
        </div>
      </div>
      <div className="fl absolute -bottom-5 left-0 z-20 border border-[#1E1512]/10 bg-[#D98A1F] px-5 py-4 text-[#1E1512] shadow-[6px_6px_0_rgb(30_21_18_/_18%)] sm:-left-7 sm:px-6">
        <p className="serif text-xl font-semibold leading-tight">Est. IIT Mandi</p>
        <p className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.15em]">
          1st–4th Year Collective
        </p>
      </div>
    </div>
  );
}

function MomentCard({ moment, index }: { moment: MomentItem; index: number }) {
  const art = momentArt[index % momentArt.length];

  return (
    <Link
      href="/events#past"
      className={`mo group relative block aspect-[4/3] overflow-hidden text-left ${momentGrid[index % momentGrid.length]}`}
      aria-label={`Explore ${moment.title} in past events`}
    >
      <div
        className="in2 absolute inset-0"
        style={{ background: art.background, color: art.ink }}
      >
        <Muggu className="absolute -right-[8%] -top-[22%] h-[88%] w-[70%] opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E1512]/85 via-[#1E1512]/10 to-transparent" />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-5 text-[#fff7e9] sm:p-7">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#F0C27B]">
            {moment.date} <span className="px-1">•</span> {moment.category}
          </p>
          <h3 className="serif mt-2 text-2xl font-semibold leading-tight sm:text-3xl">
            {moment.title}
          </h3>
        </div>
        <ArrowUpRight
          aria-hidden="true"
          className="mb-1 size-5 shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
        />
      </div>
    </Link>
  );
}

export default async function Home() {
  const [upcomingEvents, pastMoments] = await Promise.all([
    getUpcomingEvents(),
    getPastMoments(),
  ]);
  const featuredEvent =
    upcomingEvents.find((event) => event.featured) ?? upcomingEvents[0];
  const otherEvents = upcomingEvents.filter(
    (event) => event.id !== featuredEvent.id,
  );

  return (
    <>
      <section className="bgp px-5 pb-24 pt-12 sm:px-8 sm:pb-32 sm:pt-16 lg:px-12">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="eb mb-6">
              <span className="te mr-2 tracking-normal">నమస్కారం</span>
              <span aria-hidden="true">•</span> Kamand Valley, IIT Mandi
            </p>
            <h1 className="serif max-w-4xl text-[clamp(2.9rem,8.2vw,7rem)] font-semibold leading-[0.96] tracking-[-0.045em]">
              Home Away From Home, In The{" "}
              <span className="italic text-[#A83226]">Himalayas.</span>
            </h1>
            <p className="cm mt-7 max-w-xl text-base leading-7 sm:text-lg sm:leading-8">
              Find your people, celebrate the traditions you carry, and make a
              home together in the heart of Kamand Valley.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link className="btn bp" href="/events">
                Explore Events →
              </Link>
              <Link className="btn bo" href="/community/freshers-guide">
                Freshers&apos; Guide
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[27rem] lg:col-span-5 lg:max-w-none">
            <MountainPoster />
          </div>
        </div>
      </section>

      <div
        className="mqw bg-[#1E1512] py-5 text-[#FAF6F0]"
        role="region"
        aria-label="Telugu community celebrations"
      >
        <div className="mq flex w-max items-center">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 items-center"
              aria-hidden={copy === 1}
            >
              {marqueeItems.map((item, index) => (
                <span
                  className="flex items-center whitespace-nowrap px-5 text-xs font-semibold tracking-[0.17em] sm:px-8 sm:text-sm"
                  key={item}
                >
                  <span className={index % 2 === 0 ? "text-[#FAF6F0]" : "text-[#D98A1F]"}>
                    {item}
                  </span>
                  <span className="ml-10 text-[#D98A1F]" aria-hidden="true">
                    ✦
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section
        id="events"
        className="bgp px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12">
            <p className="eb">
              <span className="te mr-2 tracking-normal">వేడుకలు</span> • Next
              on campus
            </p>
            <h2 className="serif mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              Mark the calendar. Bring your people.
            </h2>
          </div>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <article className="grid overflow-hidden border border-[var(--bd)] bg-[var(--bg)] md:grid-cols-5 lg:col-span-8">
              <div className="relative flex min-h-64 flex-col justify-between overflow-hidden bg-[linear-gradient(145deg,#D98A1F_0%,#A83226_72%)] p-6 text-[#1E1512] md:col-span-2 md:min-h-full md:p-8">
                <Muggu className="absolute -right-[17%] top-[13%] w-[112%] text-[#FAF6F0]/55" />
                <div className="relative z-10 flex items-center justify-between text-[0.68rem] font-bold uppercase tracking-[0.18em]">
                  <span>JAN 2027</span>
                  <span className="te text-lg">సంక్రాంతి</span>
                </div>
                <p className="serif relative z-10 mt-12 text-[clamp(6rem,14vw,10rem)] font-semibold leading-[0.75] tracking-[-0.06em]">
                  14
                </p>
                <span className="relative z-10 mt-8 text-xs font-semibold uppercase tracking-[0.2em]">
                  Harvest Festival
                </span>
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-3 lg:p-10">
                <p className="eb">{featuredEvent.category}</p>
                <h3 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
                  {featuredEvent.title}
                </h3>
                <p className="cm mt-4 leading-7">{featuredEvent.summary}</p>
                <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <MapPin className="ca size-4 shrink-0" aria-hidden="true" />
                    <span>{featuredEvent.location}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock3 className="ca size-4 shrink-0" aria-hidden="true" />
                    <span>
                      {featuredEvent.date} · {featuredEvent.time}
                    </span>
                  </li>
                  <li className="flex items-center gap-2 sm:col-span-2">
                    <Ticket className="ca size-4 shrink-0" aria-hidden="true" />
                    <span>{featuredEvent.feeText}</span>
                  </li>
                </ul>
                <a
                  className="btn bp mt-7 w-fit"
                  href={featuredEvent.registrationUrl ?? site.urls.eventRegistration}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Register (Google Form) <ArrowUpRight aria-hidden="true" size={17} />
                </a>
              </div>
            </article>
            <aside className="lg:col-span-4">
              <h3 className="eb mb-4">Also coming up</h3>
              <div className="border-t border-[var(--bd)]">
                {otherEvents.slice(0, 2).map((event, index) => (
                  <Link
                    className="ev group flex min-h-28 items-center gap-4 border-b border-[var(--bd)] px-4 py-5"
                    href="/events#upcoming"
                    key={event.id}
                  >
                    <span className="serif text-2xl text-[#A83226]">
                      {String(index + 2).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[var(--mu)]">
                        {event.date}
                      </span>
                      <span className="serif mt-1 block text-xl font-semibold leading-snug">
                        {event.title}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="arrow size-5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="bgs border-y border-[var(--bd)] px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eb">
                <span className="te mr-2 tracking-normal">జ్ఞాపకాలు</span> •
                Campus moments
              </p>
              <h2 className="serif mt-4 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
                Memories we keep on loop.
              </h2>
            </div>
            <a
              className="btn bo"
              href={site.urls.photoArchive}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Photo Archive <ArrowUpRight aria-hidden="true" size={17} />
            </a>
          </div>
          <div className="grid gap-5 md:grid-cols-12">
            {pastMoments.slice(0, 4).map((moment, index) => (
              <MomentCard key={moment.id} moment={moment} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[linear-gradient(120deg,#A83226_0%,#1E1512_85%)] px-5 py-20 text-[#FAF6F0] sm:px-8 sm:py-28 lg:px-12">
        <Muggu className="sp pointer-events-none absolute -right-[12%] -top-[27%] w-[48rem] max-w-[80vw] text-[#D98A1F]/30" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="eb text-[#F0C27B]">
              <span className="te mr-2 tracking-normal">మన కుటుంబం</span> • For
              incoming students
            </p>
            <h2 className="serif mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl lg:text-6xl">
              Parents of Telangana &amp; AP: your child won&apos;t be alone up
              here.
            </h2>
            <div className="mt-8 flex flex-wrap gap-3">
              {[
                ["Reaching Kamand", "reaching-kamand"],
                ["Himachal Packing List", "himachal-packing-list"],
                ["Hostel & Food Tips", "hostel-food-tips"],
              ].map(([label, section]) => (
                <Link
                  className="rounded-full border border-white/45 px-4 py-2 text-sm font-medium transition-colors hover:border-[#D98A1F] hover:bg-[#D98A1F] hover:text-[#1E1512]"
                  href={`/community/freshers-guide#${section}`}
                  key={section}
                >
                  {label}
                </Link>
              ))}
            </div>
            <Link
              className="btn mt-8 border-[#FAF6F0] bg-[#FAF6F0] text-[#1E1512] hover:shadow-[4px_4px_0_#D98A1F]"
              href="/community/freshers-guide"
            >
              Read the Freshers&apos; Guide →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
