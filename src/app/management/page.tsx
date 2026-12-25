import { prisma } from "@/lib/db";
import ProfileCard from "@/components/ProfileCard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function ManagementPage() {
  const staff = await prisma.staffMember.findMany({ where: { category: "MANAGEMENT" }, orderBy: { createdAt: "asc" } });
  return (
    <main id="main">
      <PageHeader title="School Management" description="Meet the leadership team guiding Lords Care Junior School." />
      <div className="mx-auto w-full max-w-7xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        {staff.length === 0 ? <p className="text-sm text-gray-600">Profiles will be published soon.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{staff.map(s => <ProfileCard key={s.id} profile={s} />)}</div>
        )}
      </div>
    </main>
  );
}