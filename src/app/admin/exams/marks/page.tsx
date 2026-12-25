import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import AdminMarkEditor from "@/components/admin/AdminMarkEditor";
import LiveSearchInput from "@/components/shared/LiveSearchInput";

export const dynamic = "force-dynamic";

export default async function AdminMarksPage({ searchParams }: { searchParams: { classLevel?: string; q?: string } }) {
  await requireAdmin();
  const classes = await prisma.learnerProfile.findMany({
    distinct: ["classLevel"],
    select: { classLevel: true },
    orderBy: { classLevel: "asc" },
  });
  const classLevel = classes.some((item) => item.classLevel === searchParams.classLevel)
    ? searchParams.classLevel!
    : classes[0]?.classLevel || "";
  const query = (searchParams.q || "").trim();
  const marks = classLevel ? await prisma.mark.findMany({
    where: { learner: { classLevel, ...(query ? { OR: [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { admissionNo: { contains: query, mode: "insensitive" } },
    ] } : {}) } },
    include: {
      learner: { select: { firstName: true, lastName: true, admissionNo: true, stream: true } },
      subject: { select: { name: true } },
      exam: { select: { name: true, term: true, year: true } },
    },
    orderBy: [{ exam: { year: "desc" } }, { learner: { firstName: "asc" } }],
    take: 500,
  }) : [];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-3 py-5 sm:px-6 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Manage learner marks</h1>
        <p className="mt-1 text-sm text-slate-500">Admin edits are approved immediately and recorded in the audit history.</p>
      </header>
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <LiveSearchInput placeholder="Search learner name or admission number" ariaLabel="Search learner marks" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />
        <p className="mt-1 text-xs text-slate-500">{marks.length} matching mark record(s)</p>
      </div>
      <form method="GET" className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <input type="hidden" name="q" value={query} />
        <label className="min-w-48 flex-1 text-xs font-semibold text-slate-700">Class
          <select name="classLevel" defaultValue={classLevel} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">{classes.map((item) => <option key={item.classLevel} value={item.classLevel}>{item.classLevel}</option>)}</select>
        </label>
        <button className="min-h-11 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white">Load marks</button>
      </form>
      <p className="text-xs text-slate-500">Showing up to 500 recorded marks for {classLevel}{query ? ` matching “${query}”` : ""}.</p>
      <div className="space-y-2">
        {marks.map((mark) => (
          <article key={mark.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{mark.learner.firstName} {mark.learner.lastName} · {mark.subject.name}</p>
              <p className="mt-1 text-xs text-slate-500">{mark.learner.admissionNo} · {mark.learner.stream || classLevel} · {mark.exam.name} · {mark.exam.term} {mark.exam.year} · {mark.approvalStatus}</p>
            </div>
            <AdminMarkEditor markId={mark.id} score={mark.score} />
          </article>
        ))}
        {marks.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No marks match this learner search in the selected class.</p>}
      </div>
    </main>
  );
}
