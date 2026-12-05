import PageHeader from "@/components/PageHeader";
import { academics } from "@/lib/content";

export default function AcademicsPage() {
  return (
    <main id="main">
      <PageHeader title="Academics" description="Our curriculum and academic structure." />
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
        {academics.map(a => (
          <div key={a.level} className="rounded-lg border border-primary/20 bg-white p-6">
            <h2 className="text-xl font-bold text-primary">{a.level}</h2>
            <p className="mt-2 text-sm text-gray-700">{a.description}</p>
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