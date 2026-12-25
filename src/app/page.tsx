import { cacheLife } from "next/cache";
import CampusMoments from "@/components/home/CampusMoments";
import FreshersBand from "@/components/home/FreshersBand";
import GetInvolved from "@/components/home/GetInvolved";
import Hero from "@/components/home/Hero";
import Marquee from "@/components/home/Marquee";
import NextOnCampus from "@/components/home/NextOnCampus";
import { getArchiveMoments, getFeaturedCandidates } from "@/lib/home";

async function getHomeData() {
  "use cache";
  cacheLife("minutes");

  const now = new Date();
  // Phase 2 can wrap getFeaturedCandidates in "use cache" with a short cacheLife.
  const [candidates, archiveMoments] = await Promise.all([
    getFeaturedCandidates(now),
    getArchiveMoments(now),
  ]);

  return { candidates, archiveMoments };
}

export default async function Home() {
  const { candidates, archiveMoments } = await getHomeData();

  return (
    <>
      <Hero />
      <Marquee />
      <NextOnCampus candidates={candidates} />
      <CampusMoments festivals={archiveMoments} />
      <FreshersBand />
      <GetInvolved />
    </>
  );
}
