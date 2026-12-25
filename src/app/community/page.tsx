import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Muggu from "@/components/ui/Muggu";
import { siteConfig } from "@/config/site";

export default function CommunityPage() {
  return (
    <>
      <header className="relative overflow-hidden border-b border-[var(--bd)] bgp px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12">
        <Muggu className="sp pointer-events-none absolute -right-20 -top-20 w-80 text-[var(--gd)] opacity-20 sm:right-8 sm:top-4 sm:w-[25rem]" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="eb">
            <span className="te mr-2 tracking-normal">మన కుటుంబం</span> •
            Campus Community
          </p>
          <h1 className="serif mt-5 max-w-4xl text-[clamp(2.8rem,7vw,5.8rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            Find your people. Feel at home.
          </h1>
          <p className="cm mt-5 max-w-2xl text-lg leading-8">
            A Telugu community for students finding their feet, building
            friendships, and keeping a little piece of home close.
          </p>
        </div>
      </header>

      <section className="bgp px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <article className="relative grid overflow-hidden border border-[var(--bd)] bg-[var(--sf)] md:grid-cols-[1fr_0.85fr]">
            <div className="relative overflow-hidden bg-[linear-gradient(145deg,#A83226_0%,#6F1F17_75%)] p-7 text-[#FAF6F0] sm:p-10">
              <Muggu className="sp absolute -right-[15%] -top-[18%] w-[82%] text-[#D98A1F]/45" />
              <p className="eb relative z-10 text-[#F0C27B]">A warm start at IIT Mandi</p>
              <h2 className="serif relative z-10 mt-5 max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">
                New campus, new chapter. You don&apos;t have to navigate it alone.
              </h2>
              <Link className="btn bp mt-8" href="/community/freshers-guide">
                Explore the Freshers&apos; Guide{" "}
                <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10">
              <p className="eb">For students &amp; parents</p>
              <p className="cm mt-4 leading-7">
                From planning the journey to settling into hostel life, find
                practical pointers for incoming students from Telangana and
                Andhra Pradesh.
              </p>
              <Link
                className="mt-6 w-fit font-semibold text-[var(--ac)] underline decoration-[var(--gd)] decoration-2 underline-offset-4"
                href="/community/freshers-guide"
              >
                Read the guide <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>
        </div>
      </section>

      <section
        id="feedback"
        className="bgs scroll-mt-24 border-y border-[var(--bd)] px-5 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden border border-[var(--bd)] bgp p-7 sm:p-10 lg:p-12">
            <Muggu className="sp pointer-events-none absolute -right-16 -top-24 w-72 text-[var(--gd)] opacity-20 sm:right-10 sm:top-1/2 sm:w-80 sm:-translate-y-1/2" />
            <div className="relative z-10 max-w-2xl">
              <p className="eb">Your ideas belong here</p>
              <h2 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
                Pitch an Event or Share Feedback
              </h2>
              <p className="cm mt-4 leading-7">
                Have an idea for a gathering, or a thought that could make this
                community better? We&apos;d love to hear it.
              </p>
              <a
                className="btn bp mt-7"
                href={siteConfig.feedbackFormUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Suggestions Form <ArrowUpRight aria-hidden="true" size={17} />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
