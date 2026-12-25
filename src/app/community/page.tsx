import CommunityExperience from "@/components/community/CommunityExperience";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCommunityMemberCount } from "@/lib/data";

export default async function CommunityPage() {
  const initialMemberCount = await getCommunityMemberCount();

  return (
    <main>
      <section className="bg-bg px-5 pb-8 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            eyebrow="Campus community"
            title="Find your people. Feel at home."
            description="A Telugu community for students finding their feet, building friendships, and keeping a little piece of home close."
          />
        </div>
      </section>
      <CommunityExperience initialMemberCount={initialMemberCount} />
    </main>
  );
}
