import Link from "next/link";
import { ArrowDownRight } from "lucide-react";
import AlumniDirectory from "@/components/community/AlumniDirectory";
import { PageHeader } from "@/components/ui/PageHeader";
import { site, siteConfig } from "@/config/site";
import { publicReads } from "@/lib/data";
import { notFound } from "next/navigation";

export default async function AlumniPage() {
  if (!siteConfig.features.alumniDirectory) notFound();
  const profiles = await publicReads.getApprovedAlumni();

  return (
    <main className="bg-bg px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          eyebrow="Across generations"
          title="A community that keeps giving."
          description={<>Meet {site.name} alumni who have chosen to share their experience and help the next generation find its way.</>}
          actions={
            <Link className="btn bo" href="/community">
              Community Hub <ArrowDownRight aria-hidden="true" size={16} />
            </Link>
          }
        />
        <div className="mt-8">
          <AlumniDirectory initialProfiles={profiles} />
        </div>
      </div>
    </main>
  );
}
