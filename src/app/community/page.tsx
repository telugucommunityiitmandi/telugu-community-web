import CommunityExperience from "@/components/community/CommunityExperience";
import Muggu from "@/components/ui/Muggu";
import { getCommunityMemberCount } from "@/lib/data";

export default async function CommunityPage() {
  const initialMemberCount = await getCommunityMemberCount();

  return (
    <>
      <header className="relative overflow-hidden border-b border-[var(--bd)] bgp px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12">
        <Muggu className="sp pointer-events-none absolute -right-20 -top-20 w-80 text-[var(--gd)] opacity-20 sm:right-8 sm:top-4 sm:w-[25rem]" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="eb">
            <span className="te mr-2 leading-[1.6] tracking-normal">మన కుటుంబం</span> •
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
      <CommunityExperience initialMemberCount={initialMemberCount} />
    </>
  );
}
