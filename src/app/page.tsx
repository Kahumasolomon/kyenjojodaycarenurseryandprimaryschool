import Link from "next/link";
import { academics } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";
import Gallery from "@/components/Gallery";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getPublicSettings();
  
  const newsItems = await prisma.newsItem
    .findMany({ orderBy: { publishedAt: "desc" }, take: 3 })
    .catch(() => []);

  const photos = await prisma.galleryPhoto
    .findMany({ take: 8 })
    .catch(() => []);

  const shown = (v: string) => (v && v.trim() !== "" ? v : "To be updated");

  return (
    <main id="main">
      {/* HERO SECTION */}
      <section className="relative bg-primary text-white overflow-hidden">
        {/* Abstract Background Pattern */}
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
        
        <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-14 text-center sm:py-20 lg:py-28">
          <span className="bg-accent/20 text-accent-light text-xs font-bold px-3 py-1 rounded-full mb-6 tracking-widest uppercase border border-accent/30">
            Welcome to {settings.school_name}
          </span>
          <h1 className="max-w-4xl font-serif text-3xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Nurturing Bright Futures with <span className="text-accent">Love and Excellence</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-blue-100 sm:mt-6 sm:text-xl">
            {settings.motto ? `${settings.motto} — ` : ""}A safe, child-centred environment for Daycare, Nursery, and Primary education in {settings.location}.
          </p>
          <div className="mt-7 flex w-full flex-col gap-3 sm:mt-10 sm:w-auto sm:flex-row sm:gap-4">
            <Link href="/admissions" className="rounded-lg bg-accent px-8 py-3.5 text-base font-bold text-white shadow-lg hover:bg-accent-dark transition transform hover:-translate-y-1">
              Apply for Admission
            </Link>
            <Link href="/login" className="rounded-lg bg-white/10 backdrop-blur-sm border border-white/30 px-8 py-3.5 text-base font-bold text-white hover:bg-white/20 transition">
              Access Parent Portal
            </Link>
          </div>
        </div>
      </section>

      {/* APP-STYLE QUICK ACCESS GRID */}
      <section className="relative -mt-8 z-10 mx-auto max-w-5xl px-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-3 shadow-xl sm:p-8">
          <h2 className="text-center text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">Quick Access</h2>
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4 sm:gap-4">
            
            <Link href="/login" className="group flex flex-col items-center rounded-xl border border-transparent p-2 transition hover:border-blue-100 hover:bg-blue-50 sm:p-4">
              <div className="h-14 w-14 rounded-full bg-blue-100 text-primary flex items-center justify-center mb-3 group-hover:scale-110 transition">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </div>
              <span className="font-bold text-gray-800">Parent Portal</span>
              <span className="text-[10px] text-gray-500 mt-1">Fees, Grades & Alerts</span>
            </Link>

            <Link href="/login" className="group flex flex-col items-center rounded-xl border border-transparent p-2 transition hover:border-blue-100 hover:bg-blue-50 sm:p-4">
              <div className="h-14 w-14 rounded-full bg-fuchsia-100 text-accent flex items-center justify-center mb-3 group-hover:scale-110 transition">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
              </div>
              <span className="font-bold text-gray-800">Student Portal</span>
              <span className="text-[10px] text-gray-500 mt-1">Homework & Timetable</span>
            </Link>

            <Link href="/admissions" className="group flex flex-col items-center rounded-xl border border-transparent p-2 transition hover:border-blue-100 hover:bg-blue-50 sm:p-4">
              <div className="h-14 w-14 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-3 group-hover:scale-110 transition">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <span className="font-bold text-gray-800">Admissions</span>
              <span className="text-[10px] text-gray-500 mt-1">Requirements & Forms</span>
            </Link>

            <Link href="/downloads" className="group flex flex-col items-center rounded-xl border border-transparent p-2 transition hover:border-blue-100 hover:bg-blue-50 sm:p-4">
              <div className="h-14 w-14 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center mb-3 group-hover:scale-110 transition">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              </div>
              <span className="font-bold text-gray-800">Downloads</span>
              <span className="text-[10px] text-gray-500 mt-1">Documents & Forms</span>
            </Link>

          </div>
        </div>
      </section>

      {/* ABOUT SUMMARY */}
      <section className="mx-auto max-w-7xl px-4 py-12 text-center sm:py-20">
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-primary mb-4">Why Choose {settings.school_name}?</h2>
        <p className="mx-auto mb-8 max-w-3xl text-base text-gray-600 sm:mb-12 sm:text-lg">
          We provide a warm, safe, and stimulating environment where every child can thrive. Our dedicated teachers focus on both academic excellence and strong moral values.
        </p>
        
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className="h-12 w-12 bg-blue-100 text-primary rounded-xl flex items-center justify-center mb-4 mx-auto">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <h3 className="font-bold text-lg text-gray-800 mb-2">Strong Academics</h3>
            <p className="text-sm text-gray-600">Following the Ugandan curriculum with a focus on literacy, numeracy, and critical thinking.</p>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className="h-12 w-12 bg-fuchsia-100 text-accent rounded-xl flex items-center justify-center mb-4 mx-auto">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
            </div>
            <h3 className="font-bold text-lg text-gray-800 mb-2">Safe & Caring</h3>
            <p className="text-sm text-gray-600">A secure environment with strict gate collection policies and caring staff.</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className="h-12 w-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h3 className="font-bold text-lg text-gray-800 mb-2">Modern Facilities</h3>
            <p className="text-sm text-gray-600">Well-ventilated classrooms, play areas, and a library to support holistic growth.</p>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <Gallery items={photos} />

      {/* NEWS */}
      <section className="bg-gray-50 py-12 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-6 flex items-end justify-between gap-3 sm:mb-8">
            <div>
              <h2 className="font-serif text-3xl font-bold text-primary">Latest News & Events</h2>
              <p className="text-gray-600 mt-2">Stay updated with what&apos;s happening at school.</p>
            </div>
            <Link href="/news" className="hidden sm:inline-flex text-sm font-bold text-accent hover:text-accent-dark underline">
              View all
            </Link>
          </div>
          
          {newsItems.length === 0 ? (
            <p className="text-sm text-gray-600 bg-white p-6 rounded-lg text-center border">No news published yet.</p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {newsItems.map((n) => (
                <article key={n.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition flex flex-col">
                  <div className="p-6 flex-1">
                    <p className="text-xs font-bold text-accent mb-2 uppercase tracking-wide">
                      {n.publishedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <h3 className="text-lg font-bold text-primary mb-3 leading-tight">{n.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-3">{n.summary}</p>
                  </div>
                  <div className="px-6 pb-6 pt-0">
                    <Link href={`/news/${n.id}`} className="text-sm font-bold text-primary hover:text-accent transition">Read More &rarr;</Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}