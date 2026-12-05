import Link from "next/link";
import { academics } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";
import Gallery from "@/components/Gallery";
import ProfileCard from "@/components/ProfileCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getPublicSettings();
  
  const [newsItems, management, teachers, prefects, photos] = await Promise.all([
    prisma.newsItem.findMany({ orderBy: { publishedAt: "desc" }, take: 6 }).catch(() => []),
    prisma.staffMember.findMany({ where: { category: "MANAGEMENT" }, take: 3 }).catch(() => []),
    prisma.staffMember.findMany({ where: { category: "TEACHER" }, take: 3 }).catch(() => []),
    prisma.staffMember.findMany({ where: { category: "PREFECT" }, take: 3 }).catch(() => []),
    prisma.galleryPhoto.findMany({ take: 10 }).catch(() => []),
  ]);

  const shown = (v: string) => (v && v.trim() !== "" ? v : "To be updated");

  return (
    <main id="main">
      <section className="bg-primary text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-light">{settings.location} · Nursery & Primary</p>
          <h1 className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-5xl">{settings.school_name}</h1>
          <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">&ldquo;{settings.motto}&rdquo; — a caring, child-centred school serving families in {settings.location}.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/admissions" className="rounded bg-accent px-5 py-2.5 text-sm font-semibold text-primary-dark hover:bg-accent-light">Admissions & Enquiries</Link>
            <Link href="/contact" className="rounded border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Contact the school</Link>
          </div>
        </div>
      </section>

      <section aria-label="Quick contact" className="border-b border-primary/10 bg-white">
        <div className="mx-auto grid max-w-7xl gap-3 px-4 py-4 text-xs sm:grid-cols-4">
          <div><strong className="text-primary">Phone:</strong> {shown(settings.phone)}</div>
          <div><strong className="text-primary">Email:</strong> {shown(settings.email)}</div>
          <div><strong className="text-primary">WhatsApp:</strong> {shown(settings.whatsapp)}</div>
          <div>
            <strong className="text-primary">Location:</strong>{" "}
            {settings.map_url ? <a href={settings.map_url} className="underline hover:text-accent-dark">Open in Maps</a> : <span>To be updated</span>}
          </div>
        </div>
      </section>

      <Gallery items={photos} />

      <section aria-labelledby="about-heading" className="mx-auto max-w-7xl px-4 py-8">
        <h2 id="about-heading" className="font-serif text-2xl font-bold text-primary sm:text-3xl">About the School</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[{ t: "Vision", d: "Vision statement to be supplied." }, { t: "Mission", d: "Mission statement to be supplied." }, { t: "Values", d: "Core values to be supplied." }].map((c) => (
            <div key={c.t} className="rounded-lg border border-primary/20 bg-white p-4">
              <h3 className="text-sm font-semibold text-primary">{c.t}</h3>
              <p className="mt-1 text-xs text-gray-700">{c.d}</p>
              <p className="mt-2 text-[10px] uppercase tracking-wide text-accent-dark">Placeholder</p>
            </div>
          ))}
        </div>
      </section>

      {management.length > 0 && <PeoplePreview title="School Management" items={management} href="/management" />}
      {teachers.length > 0 && <PeoplePreview title="Teachers" items={teachers} href="/teachers" />}
      {prefects.length > 0 && <PeoplePreview title="Prefects Body" items={prefects} href="/prefects" />}

      <section aria-labelledby="academics-heading" className="mx-auto max-w-7xl px-4 py-8">
        <h2 id="academics-heading" className="font-serif text-2xl font-bold text-primary sm:text-3xl">Academic Structure</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {academics.map((a) => (
            <div key={a.level} className="rounded-lg border border-primary/20 bg-white p-4">
              <h3 className="text-sm font-semibold text-primary">{a.level}</h3>
              <p className="mt-1 text-xs text-gray-700">{a.description}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {a.classes.map((c) => <li key={c} className="rounded bg-primary/10 px-2 py-1 text-[11px] text-primary">{c}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="news-heading" className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex items-end justify-between">
          <h2 id="news-heading" className="font-serif text-2xl font-bold text-primary sm:text-3xl">News & Events</h2>
          <Link href="/news" className="text-xs font-semibold text-primary underline">View all</Link>
        </div>
        {newsItems.length === 0 ? (
          <p className="mt-4 text-sm text-gray-600">No news yet — authorised staff can publish from the admin.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {newsItems.map((n) => (
              <article key={n.id} className="rounded-lg border border-primary/20 bg-white p-4">
                <p className="text-[10px] uppercase tracking-wide text-accent-dark">{n.publishedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                <h3 className="mt-1 text-sm font-semibold text-primary">{n.title}</h3>
                <p className="mt-2 text-xs text-gray-700">{n.summary}</p>
                {n.isPlaceholder && <span className="mt-2 inline-block rounded bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-dark">Placeholder — to be updated</span>}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function PeoplePreview({ title, items, href }: { title: string; items: any[]; href: string }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex items-end justify-between">
        <h2 className="font-serif text-2xl font-bold text-primary sm:text-3xl">{title}</h2>
        <Link href={href} className="text-xs font-semibold text-primary underline">View all</Link>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => <ProfileCard key={p.id} profile={p} />)}
      </div>
    </section>
  );
}