import CampusMoments from "@/components/home/CampusMoments";
import FreshersBand from "@/components/home/FreshersBand";
import GetInvolved from "@/components/home/GetInvolved";
import Hero from "@/components/home/Hero";
import Marquee from "@/components/home/Marquee";
import NextOnCampus from "@/components/home/NextOnCampus";
import { getArchiveMoments, getFeaturedCandidates } from "@/lib/home";

export default async function Home() {
  const [candidates, archiveMoments] = await Promise.all([
    getFeaturedCandidates(),
    getArchiveMoments(),
  ]);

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
