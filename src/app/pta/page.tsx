import { prisma } from "@/lib/db";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function PTAPage() {
  const ptaMembers = await prisma.communityProfile.findMany({
    where: { type: "PTA" },
    orderBy: { createdAt: "asc" },
  });

  return (
    <main id="main">
      <PageHeader title="Parents & Teachers Association (PTA)" description="Working together for the success of our learners." />
      <div className="mx-auto w-full max-w-7xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        {ptaMembers.length === 0 ? (
          <p className="text-sm text-gray-600">PTA leadership profiles will be published soon.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ptaMembers.map(member => (
              <article key={member.id} className="rounded-lg border border-primary/20 bg-white p-4 shadow-sm flex flex-col items-center text-center">
                {member.photoUrl ? (
                  <img src={member.photoUrl} alt={member.name} className="h-20 w-20 rounded-full object-cover mb-3" />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xl mb-3">
                    {member.name.charAt(0)}
                  </div>
                )}
                <h3 className="break-words text-sm font-semibold text-primary">{member.name}</h3>
                <p className="text-xs text-accent-dark font-medium mb-2">{member.title}</p>
                {member.bio && <p className="text-xs text-gray-600">{member.bio}</p>}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}