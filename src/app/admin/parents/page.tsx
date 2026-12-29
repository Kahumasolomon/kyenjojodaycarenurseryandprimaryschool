import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import LiveSearchInput from "@/components/shared/LiveSearchInput";

export const dynamic = "force-dynamic";

export default async function AdminParentsPage({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  await requireAdmin();
  const query = (searchParams.q || "").trim();
  const page = Math.max(1, Number.parseInt(searchParams.page || "1", 10) || 1);
  const pageSize = 30;
  const where: any = query ? { OR: [
    { phone: { contains: query, mode: "insensitive" } },
    { user: { is: { name: { contains: query, mode: "insensitive" } } } },
    { user: { is: { email: { contains: query, mode: "insensitive" } } } },
    { learners: { some: { learner: { is: { OR: [
      { fatherName: { contains: query, mode: "insensitive" } },
      { motherName: { contains: query, mode: "insensitive" } },
    ] } } } } },
  ] } : {};
  const [guardians, totalGuardians] = await Promise.all([
    prisma.guardianProfile.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, status: true } },
      learners: {
        include: {
          learner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              admissionNo: true,
              classLevel: true,
              stream: true,
              fatherName: true,
              fatherPhone: true,
              motherName: true,
              motherPhone: true,
            },
          },
        },
      },
    },
    where,
    orderBy: { user: { name: "asc" } },
    skip: (page - 1) * pageSize,
    take: pageSize,
  }),
    prisma.guardianProfile.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalGuardians / pageSize));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Parent & Guardian Accounts</h1>
          <p className="mt-1 text-sm text-gray-600">Create parent logins and check which learners are linked to each account.</p>
        </div>
        <Link href="/admin/parents/new" className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          + Add Parent Account
        </Link>
      </div>

      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-3">
        <LiveSearchInput placeholder="Search parent name, email or phone" ariaLabel="Search parent accounts" className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
      </div>
      <p className="mb-3 text-xs text-gray-500">{totalGuardians} matching parent/guardian profile(s)</p>
      {guardians.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <h2 className="font-semibold text-gray-800">No parent accounts yet</h2>
          <p className="mt-1 text-sm text-gray-500">Create a parent account and link it to the correct learner or learners.</p>
          <Link href="/admin/parents/new" className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
            Create first parent account
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {guardians.map((guardian) => {
            const matchedLink = guardian.learners.find(({ learner }) =>
              Boolean(guardian.phone && (learner.fatherPhone === guardian.phone || learner.motherPhone === guardian.phone))
            );
            const displayName = guardian.user?.name || (
              matchedLink?.learner.fatherPhone === guardian.phone
                ? matchedLink?.learner.fatherName
                : matchedLink?.learner.motherName
            ) || "Parent profile";
            return (
            <article key={guardian.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words font-semibold text-gray-900">{guardian.user ? <Link href={`/admin/parents/${guardian.id}`} className="hover:text-primary hover:underline">{displayName}</Link> : displayName}</h2>
                  <p className="break-all text-sm text-gray-600">{guardian.user?.email || "No login account linked"}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${guardian.user?.status === "ACTIVE" ? "bg-green-50 text-green-700" : guardian.user?.status === "PENDING" ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-gray-600"}`}>
                  {guardian.user?.status || "No login"}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 text-sm">
                <div>
                  <dt className="text-xs text-gray-500">Phone</dt>
                  <dd className="font-medium text-gray-800">{guardian.phone || "Not provided"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Relationship</dt>
                  <dd className="font-medium text-gray-800">{guardian.relationship || "Not specified"}</dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <span className="text-xs text-gray-500">{guardian.user ? "Review or manage this parent account" : "Profile created from learner admission"}</span>
                {guardian.user ? (
                  <Link href={`/admin/parents/${guardian.id}`} className="inline-flex min-h-9 items-center rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/5">
                    {guardian.user.status === "PENDING" ? "Review Registration" : "Edit Account"}
                  </Link>
                ) : (
                  <Link href="/admin/parents/new" className="inline-flex min-h-9 items-center rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/5">Create Login</Link>
                )}
              </div>

              <details className="mt-3 border-t border-gray-100 pt-3">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold uppercase tracking-wide text-gray-500 [&::-webkit-details-marker]:hidden">
                  <span>Linked learners · {guardian.learners.length}</span>
                  <span className="text-[11px] font-semibold normal-case tracking-normal text-primary">View learners</span>
                </summary>
                <div className="mt-2">
                  {guardian.learners.length ? (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {guardian.learners.map(({ learner }) => (
                        <li key={learner.id} className="min-w-0 rounded-lg bg-gray-50 px-3 py-2 text-sm">
                          <p className="break-words font-medium text-gray-800"><Link href={`/admin/learners/${learner.id}`} className="hover:text-primary hover:underline">{learner.firstName} {learner.lastName}</Link></p>
                          <p className="text-xs text-gray-500">Adm: {learner.admissionNo} · {learner.classLevel}{learner.stream ? ` · ${learner.stream}` : ""}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-amber-700">No learner linked yet.</p>
                  )}
                </div>
              </details>
            </article>
            );
          })}
        </div>
      )}
      <nav aria-label="Parent account pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3 text-sm">
        <p className="text-gray-600">Page {Math.min(page, totalPages)} of {totalPages} · Showing {guardians.length} of {totalGuardians}</p>
        <div className="flex gap-2">
          <a aria-disabled={page <= 1} className={`rounded-lg border px-4 py-2 font-semibold ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-gray-50"}`} href={`?q=${encodeURIComponent(query)}&page=${Math.max(1, page - 1)}`}>Previous</a>
          <a aria-disabled={page >= totalPages} className={`rounded-lg border px-4 py-2 font-semibold ${page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-gray-50"}`} href={`?q=${encodeURIComponent(query)}&page=${Math.min(totalPages, page + 1)}`}>Next</a>
        </div>
      </nav>
    </div>
  );
}
