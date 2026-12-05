import { prisma } from "@/lib/db";
import ProfileCard from "@/components/ProfileCard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function PrefectsPage() {
  const staff = await prisma.staffMember.findMany({ where: { category: "PREFECT" }, orderBy: { createdAt: "asc" } });
  return (
    <main id="main">
      <PageHeader title="Prefects Body" description="Learner leaders serving the school community with integrity." />
      <div className="mx-auto max-w-7xl px-4 py-10">
        {staff.length === 0 ? <p className="text-sm text-gray-600">Profiles will be published soon.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{staff.map(s => <ProfileCard key={s.id} profile={s} />)}</div>
        )}
      </div>
    </main>
  );
}