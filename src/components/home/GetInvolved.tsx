import Link from "next/link";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { siteConfig } from "@/config/site";

const cards = [
  {
    title: "Volunteer",
    description: "Help bring a festival or campus gathering to life.",
    href: "/events#upcoming",
    link: "Find an event",
  },
  {
    title: "Join the community",
    description: "Meet Telugu students and find your people at Kamand.",
    href: "/community",
    link: "Explore the community",
  },
  ...(siteConfig.features.alumniDirectory
    ? [
        {
          title: "Alumni",
          description: "Connect with alumni who are open to sharing guidance.",
          href: "/community/alumni",
          link: "Visit the alumni directory",
        },
      ]
    : []),
];

export default function GetInvolved() {
  return (
    <section className="bg-bg px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 max-w-3xl">
          <p className="eb">Be part of it</p>
          <h2 className="serif mt-4 text-4xl font-semibold leading-tight sm:text-5xl">
            There is a place for you here.
          </h2>
        </header>
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <SurfaceCard
              as="article"
              className="flex min-h-56 flex-col"
              key={card.title}
              tone="sand"
            >
              <h3 className="serif text-2xl font-semibold">{card.title}</h3>
              <p className="mt-3 flex-1 leading-6 text-muted">
                {card.description}
              </p>
              <Link className="bgh mt-5 w-fit font-semibold" href={card.href}>
                {card.link} →
              </Link>
            </SurfaceCard>
          ))}
        </div>
      </div>
    </section>
  );
}
