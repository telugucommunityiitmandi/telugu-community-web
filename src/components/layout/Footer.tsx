import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { site, siteConfig } from "@/config/site";
import { Te } from "@/components/ui/Te";

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
];

const communityLinks = [
  { label: "Hub", href: "/community" },
  { label: "Freshers' Guide", href: "/community/freshers-guide" },
  ...(siteConfig.features.alumniDirectory
    ? [{ label: "Alumni", href: "/community/alumni" }]
    : []),
];

const aboutLinks = [
  { label: "Our story", href: "/about#story" },
  { label: "Team", href: "/about#team" },
  { label: "Contact", href: "/about#contact" },
];

const columns = [
  { title: "Explore", links: exploreLinks },
  { title: "Community", links: communityLinks },
  { title: "About", links: aboutLinks },
];

export default function Footer() {
  return (
    <footer className="site-footer surface-inverse border-t border-border bg-dark text-on-inverse">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Link href="/" className="serif inline-flex min-h-11 flex-col justify-center text-xl font-semibold leading-tight text-on-inverse no-underline">
            {site.name}
            <Te className="mt-1 text-sm">{site.nameTe}</Te>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-on-inverse/80">
            A home away from home for Telugu students at {site.subtitle}.
          </p>
          <a
            href={site.urls.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-on-inverse no-underline hover:underline"
          >
            Instagram <ArrowUpRight aria-hidden="true" size={15} />
          </a>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="eb-inverse mb-2 min-h-11 content-center">{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="flex min-h-11 items-center text-sm text-on-inverse/80 no-underline hover:text-on-inverse hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="mx-auto max-w-7xl px-5 py-4 text-xl font-semibold text-on-inverse/30 sm:px-8 sm:text-2xl"
      >
        <Te>{site.nameTe}</Te>
        <span> · {site.name}</span>
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-on-inverse/20 px-5 py-3 text-xs sm:px-8">
        <span className="min-h-11 content-center text-on-inverse/80">
          © 2027 {site.name}, {site.subtitle} · All times in IST
        </span>
        <div className="flex items-center gap-4">
          <Link
            href={site.urls.privacy}
            className="flex min-h-11 items-center text-on-inverse/80 no-underline hover:text-on-inverse hover:underline"
          >
            Privacy
          </Link>
          <Link
            href="/admin"
            className="flex min-h-11 items-center text-on-inverse/80 no-underline hover:text-on-inverse hover:underline"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
