import PageHeader from "@/components/PageHeader";
import { academics } from "@/lib/content";

export default function AcademicsPage() {
  return (
    <main id="main">
      <PageHeader title="Academics" description="Our curriculum and academic structure." />
      <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-7 sm:space-y-8 sm:px-6 sm:py-10">
        {academics.map(a => (
          <div key={a.level} className="min-w-0 rounded-xl border border-primary/20 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="break-words text-xl font-bold text-primary">{a.level}</h2>
            <p className="mt-2 break-words text-sm leading-relaxed text-gray-700">{a.description}</p>
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-gray-800">Classes Offered:</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {a.classes.map(c => <li key={c} className="rounded bg-primary/10 px-3 py-1 text-xs text-primary">{c}</li>)}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}