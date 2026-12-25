import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Muggu from "@/components/ui/Muggu";

export default function AdminPage() {
  return (
    <section className="bgp px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
      <div className="mx-auto max-w-3xl">
        <article className="relative overflow-hidden border border-[var(--bd)] bg-[var(--sf)] p-7 sm:p-12">
          <Muggu className="sp pointer-events-none absolute -right-16 -top-16 w-64 text-[var(--gd)] opacity-20" />
          <div className="relative z-10">
            <p className="eb">A note for the core team</p>
            <h1 className="serif mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              The community keeps growing. The admin portal comes next.
            </h1>
            <p className="cm mt-5 max-w-2xl leading-7">
              This space is reserved for active Telugu Community core team
              members. IIT Mandi Google OAuth for{" "}
              <span className="font-semibold text-[var(--tx)]">
                @students.iitmandi.ac.in
              </span>{" "}
              accounts and Neon Postgres administration are planned for Phase
              2. The portal will be activated when that work is ready.
            </p>
            <Link className="btn bp mt-8" href="/">
              <ArrowLeft aria-hidden="true" size={17} />
              Back to Home
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
