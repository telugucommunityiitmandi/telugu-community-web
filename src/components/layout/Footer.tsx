import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { navigation, site } from "@/config/site";

export default function Footer() {
  const columns = navigation.filter((item) => item.children);

  return (
    <footer className="site-footer overflow-hidden border-t border-[var(--bd)] bg-[var(--sf)]">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_2fr]">
        <div>
          <Link href="/" className="serif text-xl font-semibold no-underline">
            {site.name}
          </Link>
          <p className="cm mt-2 max-w-xs text-sm leading-6">
            A home away from home for Telugu students at {site.subtitle}.
          </p>
          <a
            href={site.urls.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium no-underline hover:text-[var(--ac)]"
          >
            Instagram <ArrowUpRight aria-hidden="true" size={15} />
          </a>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.label}>
              <h2 className="eb mb-4">{column.label}</h2>
              <ul className="space-y-3">
                {column.children?.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="cm text-sm no-underline transition-colors hover:text-[var(--ac)]"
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
        className="te select-none whitespace-nowrap text-center text-[clamp(2rem,8vw,7.5rem)] font-semibold leading-none tracking-[-0.06em] text-[var(--ac)] opacity-[0.12]"
      >
        తెలుగు కమ్యూనిటీ • IIT MANDI
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between border-t border-[var(--bd)] px-5 py-5 text-xs sm:px-8">
        <span className="cm">© 2027 {site.name}, {site.subtitle}</span>
        <Link href="/admin" className="cm no-underline transition-colors hover:text-[var(--ac)]">
          Admin
        </Link>
      </div>
    </footer>
  );
}
