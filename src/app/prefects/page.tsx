import { prisma } from "@/lib/db";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function PrefectsPage() {
  const prefects = await prisma.communityProfile.findMany({
    where: { type: "PREFECT" },
    orderBy: { createdAt: "asc" },
  });

  return (
    <main id="main">
      <PageHeader title="Prefects Body" description="Learner leaders serving the school community with integrity." />
      <div className="mx-auto w-full max-w-7xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        {prefects.length === 0 ? (
          <p className="text-sm text-gray-600">Prefect profiles will be published soon.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {prefects.map(prefect => (
              <article key={prefect.id} className="rounded-lg border border-primary/20 bg-white p-4 shadow-sm flex flex-col items-center text-center">
                {prefect.photoUrl ? (
                  <img src={prefect.photoUrl} alt={prefect.name} className="h-20 w-20 rounded-full object-cover mb-3" />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xl mb-3">
                    {prefect.name.charAt(0)}
                  </div>
                )}
                <h3 className="break-words text-sm font-semibold text-primary">{prefect.name}</h3>
                <p className="text-xs text-accent-dark font-medium mb-2">{prefect.title}</p>
                {prefect.bio && <p className="text-xs text-gray-600">{prefect.bio}</p>}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}