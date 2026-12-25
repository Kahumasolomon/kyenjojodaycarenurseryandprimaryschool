import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import { requestProgressionParentResponseAction, decideLearnerProgressionAction, returnProgressionForRevisionAction, approveEarlyLearnerProgressionAction, approveLearnerPlacementCorrectionAction } from "@/app/progressions/actions";
import Link from "next/link";
import PrintProgressionsButton from "./PrintProgressionsButton";
import LiveSearchInput from "@/components/shared/LiveSearchInput";

export const dynamic = "force-dynamic";

export default async function AdminProgressionsPage({ searchParams }: { searchParams: { status?: string; year?: string; class?: string; stream?: string; response?: string; sort?: string; error?: string; q?: string } }) {
  await requireAdmin();
  const settings = await getPublicSettings();
  const progressionFilter: any = {};
  if (searchParams.class) progressionFilter.sourceClassLevel = searchParams.class;
  if (searchParams.stream) progressionFilter.sourceStream = searchParams.stream;
  if (searchParams.response === "DISAGREE") progressionFilter.parentResponses = { some: { response: "DISAGREE" } };
  const sortOrder: any = searchParams.sort === "learner" ? [{ learner: { firstName: "asc" } }, { learner: { lastName: "asc" } }] : searchParams.sort === "oldest" ? [{ createdAt: "asc" }] : [{ createdAt: "desc" }];
  const learnerFilter: any = {};
  if (searchParams.q) learnerFilter.OR = [
    { firstName: { contains: searchParams.q, mode: "insensitive" } },
    { lastName: { contains: searchParams.q, mode: "insensitive" } },
    { admissionNo: { contains: searchParams.q, mode: "insensitive" } },
  ];
  if (searchParams.status) progressionFilter.status = searchParams.status;
  if (searchParams.year) progressionFilter.targetAcademicYearId = searchParams.year;
  if (Object.keys(learnerFilter).length) progressionFilter.learner = learnerFilter;

  const [years, streams, progressions, corrections] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: { name: "desc" } }),
    prisma.learnerProgression.findMany({ distinct: ["sourceStream"], select: { sourceStream: true }, orderBy: { sourceStream: "asc" } }),
    prisma.learnerProgression.findMany({
      where: progressionFilter,
      include: {
        learner: { select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true } },
        sourceAcademicYear: true,
        targetAcademicYear: true,
        recommendedByTeacher: { include: { user: { select: { name: true } } } },
        parentResponses: { include: { guardian: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } },
        approvals: true,
        events: { orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: sortOrder,
    }),
    prisma.learnerPlacementCorrection.findMany({
      include: {
        learner: { select: { id: true, firstName: true, lastName: true, admissionNo: true } },
        academicYear: { select: { name: true } },
        requestedByTeacher: { include: { user: { select: { name: true } } } },
        approvals: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  const pendingCount = progressions.filter((item) => ["PENDING_REVIEW", "PENDING_PARENT_RESPONSE", "PARENT_RESPONDED"].includes(item.status)).length;

  return <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-5 sm:py-6 print:max-w-none print:space-y-3 print:px-0 print:py-0">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{settings.school_name}</p>
        {settings.motto && <p className="mt-1 text-xs italic text-slate-500">“{settings.motto}”</p>}
        <h1 className="break-words text-2xl font-bold text-slate-900">Learner progression register</h1>
        <p className="mt-1 text-sm text-slate-600">Review class-teacher recommendations, parent responses and final decisions. Approved decisions create the target-year enrolment.</p>
        <p className="mt-1 text-xs text-slate-500">Generated: {new Date().toLocaleString("en-GB")}</p>
      </div>
      <PrintProgressionsButton />
    </header>

    {searchParams.error === "no-parent-account" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">No linked parent app account was found for this learner. The proposal was not sent and the case remains awaiting review. Link the parent account before trying again.</p>}
    {searchParams.error === "decision-conflict" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The decision could not be completed. The learner may already have an enrolment for that academic year, or the case changed while you were reviewing it. Check the learner’s enrolment and progression history before retrying.</p>}
    {searchParams.error === "response-window-open" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The parent response period is still open. Approval can proceed after 24 hours unless the latest parent response is agreement.</p>}
    {searchParams.error === "decision-reason-required" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Enter a reason before approving without parent agreement or rejecting the recommendation.</p>}
    {searchParams.error === "override-reason-required" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">A parent disagreed. Enter the override reason to explain why the school is approving a different decision.</p>}
    {["early-approvals-pending","approval-password-invalid","approval-already-recorded","correction-approval-conflict"].includes(searchParams.error || "") && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{searchParams.error === "early-approvals-pending" ? "Early promotion needs confirmation from the Class Teacher, Admin and Head Teacher before the final decision." : searchParams.error === "approval-already-recorded" ? "Your approval has already been recorded." : searchParams.error === "correction-approval-conflict" ? "The correction changed while approvals were being recorded. Refresh and review its current status." : "Your password could not be verified. No approval was recorded."}</p>}
    <div className="grid grid-cols-1 gap-2 text-center sm:grid-cols-3">
      <div className="rounded-lg border bg-white p-3"><p className="text-xs text-slate-500">Matching cases</p><p className="text-xl font-bold">{progressions.length}</p></div>
      <div className="rounded-lg border bg-white p-3"><p className="text-xs text-slate-500">Awaiting action</p><p className="text-xl font-bold">{pendingCount}</p></div>
      <div className="rounded-lg border bg-white p-3"><p className="text-xs text-slate-500">Completed</p><p className="text-xl font-bold">{progressions.length - pendingCount}</p></div>
    </div>

    {corrections.length > 0 && <section className="space-y-3">
      <div><h2 className="text-lg font-bold text-slate-900">Placement correction requests</h2><p className="text-xs text-slate-500">The Class Teacher requests a correction to the previous class. Admin and Head Teacher must each confirm with their own password.</p></div>
      {corrections.map((item) => <article key={item.id} className="rounded-xl border border-amber-200 bg-white p-4">
        <div className="flex flex-wrap justify-between gap-2"><div><Link href={"/admin/learners/" + item.learner.id} className="font-semibold text-indigo-700">{item.learner.firstName} {item.learner.lastName}</Link><p className="text-xs text-slate-500">{item.learner.admissionNo} · {item.sourceClassLevel} → {item.correctedClassLevel} · {item.academicYear.name}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{item.status.replaceAll("_", " ")}</span></div>
        <p className="mt-2 text-sm">{item.reason}</p><p className="mt-1 text-xs text-slate-500">Requested by {item.requestedByTeacher.user?.name || "Class Teacher"} · Admin {item.approvals.some((a) => a.approvalRole === "ADMIN") ? "approved" : "pending"} · Head Teacher {item.approvals.some((a) => a.approvalRole === "HEAD_TEACHER") ? "approved" : "pending"}</p>
        {item.status === "PENDING_APPROVAL" && !item.approvals.some((a) => a.approvalRole === "ADMIN") && <form action={approveLearnerPlacementCorrectionAction} className="mt-3 flex flex-wrap gap-2"><input type="hidden" name="correctionId" value={item.id}/><input type="password" name="password" required autoComplete="current-password" placeholder="Your Admin password" className="min-w-0 flex-1 rounded border p-2 text-sm"/><button className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Confirm Admin approval</button></form>}
      </article>)}
    </section>}
    <div className="print:hidden rounded-xl border bg-white p-3">
      <LiveSearchInput placeholder="Search learner name or admission number" ariaLabel="Search progression register" className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
      <p className="mt-1 text-xs text-slate-500">{progressions.length} matching progression case(s)</p>
    </div>
    <form method="get" className="print:hidden grid gap-2 rounded-xl border bg-white p-3 sm:grid-cols-4">
      <input type="hidden" name="q" value={searchParams.q || ""} />
      <select name="year" defaultValue={searchParams.year || ""} className="rounded-lg border px-3 py-2 text-sm"><option value="">All target years</option>{years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</select>
      <select name="status" defaultValue={searchParams.status || ""} className="rounded-lg border px-3 py-2 text-sm"><option value="">All statuses</option>{["PENDING_REVIEW", "PENDING_PARENT_RESPONSE", "PARENT_RESPONDED", "RETURNED", "APPROVED", "REJECTED"].map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select>
      <select name="response" defaultValue={searchParams.response || ""} className="rounded-lg border px-3 py-2 text-sm"><option value="">All parent responses</option><option value="DISAGREE">Parent disagreement</option></select>
      <select name="class" defaultValue={searchParams.class || ""} className="rounded-lg border px-3 py-2 text-sm"><option value="">All classes</option>{["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"].map((value) => <option key={value} value={value}>{value}</option>)}</select>
      <select name="stream" defaultValue={searchParams.stream || ""} className="rounded-lg border px-3 py-2 text-sm"><option value="">All streams</option>{streams.filter((item) => item.sourceStream).map((item) => <option key={item.sourceStream} value={item.sourceStream!}>{item.sourceStream}</option>)}</select>
      <select name="sort" defaultValue={searchParams.sort || "newest"} className="rounded-lg border px-3 py-2 text-sm"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="learner">Learner name</option></select>
      <div className="flex flex-col gap-2 sm:flex-row"><button className="min-h-11 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Apply filters</button><Link href="/admin/progressions" className="inline-flex min-h-11 items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold">Clear</Link></div>
    </form>

    {progressions.length === 0 && <p className="rounded-xl border bg-white p-5 text-sm text-slate-600">No progression recommendations match these filters.</p>}
    <div className="space-y-4">{progressions.map((item) => {
      const pending = ["PENDING_REVIEW", "PENDING_PARENT_RESPONSE", "PARENT_RESPONDED"].includes(item.status);
      return <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 print:break-inside-avoid">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><Link href={"/admin/learners/" + item.learner.id} className="font-bold text-indigo-700 hover:underline print:text-black">{item.learner.firstName} {item.learner.lastName}</Link><p className="text-xs text-slate-500">{item.learner.admissionNo} · {item.sourceClassLevel}{item.sourceStream ? " " + item.sourceStream : ""} → {item.proposedClassLevel}{item.proposedStream ? " " + item.proposedStream : ""} · {item.targetAcademicYear.name}</p></div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{item.status.replaceAll("_", " ")}</span>
        </div>
        <p className="mt-3 text-sm"><b>{item.recommendationType === "REPEAT" ? "Repeating recommendation" : "Promotion recommendation"}</b> · {item.recommendationReason}</p>{item.earlyPromotion && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900"><b>Early promotion approvals:</b> Class Teacher {item.approvals.some((a) => a.approvalRole === "CLASS_TEACHER") ? "confirmed" : "pending"} · Admin {item.approvals.some((a) => a.approvalRole === "ADMIN") ? "confirmed" : "pending"} · Head Teacher {item.approvals.some((a) => a.approvalRole === "HEAD_TEACHER") ? "confirmed" : "pending"}</p>}
        <p className="mt-1 text-xs text-slate-500">Recommended by {item.recommendedByTeacher?.user?.name || "Staff record unavailable"} · Parent responses: {item.parentResponses.length}{item.parentResponseDeadline ? " · Response deadline: " + item.parentResponseDeadline.toLocaleDateString("en-GB") : ""}</p>
        {item.parentResponses.map((response) => <div key={response.id} className="mt-2 rounded-lg bg-slate-50 p-3 text-xs"><b>{response.guardian?.user?.name || "Parent"}: {response.response}</b>{response.message ? <p className="mt-1">{response.message}</p> : null}<p className="mt-1 text-slate-400">{response.createdAt.toLocaleString("en-GB")}</p></div>)}
        {item.earlyPromotion && <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><b>Early promotion · approvals:</b> Class Teacher {item.approvals.some((a) => a.approvalRole === "CLASS_TEACHER") ? "confirmed" : "pending"} · Admin {item.approvals.some((a) => a.approvalRole === "ADMIN") ? "confirmed" : "pending"} · Head Teacher {item.approvals.some((a) => a.approvalRole === "HEAD_TEACHER") ? "confirmed" : "pending"}</div>}
        {item.earlyPromotion && pending && !item.approvals.some((a) => a.approvalRole === "ADMIN") && <form action={approveEarlyLearnerProgressionAction} className="mt-3 flex flex-wrap gap-2 print:hidden"><input type="hidden" name="progressionId" value={item.id}/><input type="password" name="password" required autoComplete="current-password" placeholder="Your Admin password" className="min-w-0 flex-1 rounded border p-2 text-sm"/><button className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white">Confirm Admin early-promotion approval</button></form>}
        {pending && <div className="mt-4 grid gap-3 border-t pt-4 print:hidden">
          {item.status === "PENDING_REVIEW" && <form action={requestProgressionParentResponseAction}><input type="hidden" name="progressionId" value={item.id} /><button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Send proposal to parent</button></form>}
          <form action={decideLearnerProgressionAction} className="grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="progressionId" value={item.id} />
            <label className="text-xs font-semibold text-slate-700">Decision reason<textarea name="reason" className="mt-1 min-h-16 w-full rounded-lg border p-2 text-sm" placeholder="Required for no response, discussion request, or rejection." /></label>
            <label className="text-xs font-semibold text-slate-700">Override reason<textarea name="overrideReason" className="mt-1 min-h-16 w-full rounded-lg border p-2 text-sm" placeholder="Required if parent disagreed and school approves anyway." /></label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">{item.status !== "PENDING_REVIEW" && <button name="decision" value="APPROVE" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Approve and enrol</button>}<button name="decision" value="REJECT" className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700">Reject</button></div>
          </form>
          {item.status === "PENDING_REVIEW" && <form action={returnProgressionForRevisionAction} className="flex flex-wrap gap-2"><input type="hidden" name="progressionId" value={item.id} /><input name="reason" required placeholder="Reason for returning to teacher" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" /><button className="rounded-lg border px-4 py-2 text-sm font-semibold">Return for revision</button></form>}
          {item.parentResponses.some((response) => response.response === "DISAGREE") && <p className="text-xs font-semibold text-amber-700">A parent disagreed. An override reason is required to approve.</p>}
        </div>}
        {item.completedAt && <p className="mt-3 text-xs text-slate-500">Decision: {item.finalDecision} · {item.approvedAt?.toLocaleString("en-GB")} · {item.approvalReason || item.overrideReason || "No additional reason recorded"}</p>}
      </article>;
    })}</div>
  </div>;
}
