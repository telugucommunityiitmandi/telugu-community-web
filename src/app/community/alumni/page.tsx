import Link from "next/link";
import { ArrowDownRight } from "lucide-react";
import AlumniDirectory from "@/components/community/AlumniDirectory";
import Muggu from "@/components/ui/Muggu";
import { siteConfig } from "@/config/site";
import { getApprovedAlumni } from "@/lib/data";
import { notFound } from "next/navigation";

export default async function AlumniPage() {
  if (!siteConfig.features.alumniDirectory) notFound();
  const profiles = await getApprovedAlumni();

  return (
    <>
      <header className="relative overflow-hidden border-b border-[var(--bd)] bgp px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12">
        <Muggu className="sp pointer-events-none absolute -right-20 -top-20 w-80 text-[var(--gd)] opacity-20 sm:right-8 sm:top-4 sm:w-[25rem]" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="eb"><span className="te mr-2 leading-[1.6] tracking-normal">జ్ఞాపకాలు</span> • Across generations</p>
          <h1 className="serif mt-5 max-w-4xl text-[clamp(2.8rem,7vw,5.8rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            A community that keeps giving.
          </h1>
          <p className="cm mt-5 max-w-2xl text-lg leading-8">
            Meet Telugu Community alumni who have chosen to share their experience and help the next generation find its way.
          </p>
          <Link className="btn bo mt-8 w-fit" href="/community">
            Community Hub <ArrowDownRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </header>
      <AlumniDirectory initialProfiles={profiles} />
    </>
  );
}
