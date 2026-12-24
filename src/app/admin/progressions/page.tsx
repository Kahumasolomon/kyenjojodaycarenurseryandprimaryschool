import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { requestProgressionParentResponseAction, decideLearnerProgressionAction, returnProgressionForRevisionAction } from "@/app/progressions/actions";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminProgressionsPage() {
  await requireAdmin();
  const [years, progressions] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: { name: "desc" } }),
    prisma.learnerProgression.findMany({
      include: {
        learner: { select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true } },
        sourceAcademicYear: true,
        targetAcademicYear: true,
        recommendedByTeacher: { include: { user: { select: { name: true } } } },
        parentResponses: { include: { guardian: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } },
        events: { orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
  ]);
  return <div className="mx-auto max-w-6xl space-y-5">
    <header><h1 className="text-2xl font-bold text-slate-900">Learner progression</h1><p className="mt-1 text-sm text-slate-600">Review class-teacher recommendations, parent responses and final decisions. Approval records the learner’s enrolment for the target year.</p></header>
    <div className="flex flex-wrap gap-2 text-xs text-slate-600">{years.map((year) => <span key={year.id} className="rounded-full border bg-white px-3 py-1">{year.name}{year.isCurrent ? " · Current" : ""}</span>)}</div>
    {progressions.length === 0 && <p className="rounded-xl border bg-white p-5 text-sm text-slate-600">No progression recommendations have been submitted.</p>}
    <div className="space-y-4">{progressions.map((item) => {
      const latest = item.parentResponses[item.parentResponses.length - 1];
      const pending = ["PENDING_REVIEW", "PENDING_PARENT_RESPONSE", "PARENT_RESPONDED"].includes(item.status);
      return <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><Link href={`/admin/learners/${item.learner.id}`} className="font-bold text-indigo-700 hover:underline">{item.learner.firstName} {item.learner.lastName}</Link><p className="text-xs text-slate-500">{item.learner.admissionNo} · {item.sourceClassLevel}{item.sourceStream ? " " + item.sourceStream : ""} → {item.proposedClassLevel}{item.proposedStream ? " " + item.proposedStream : ""} · {item.targetAcademicYear.name}</p></div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{item.status.replaceAll("_"," ")}</span>
        </div>
        <p className="mt-3 text-sm"><b>{item.recommendationType === "REPEAT" ? "Repeating recommendation" : "Promotion recommendation"}</b> · {item.recommendationReason}</p>
        <p className="mt-1 text-xs text-slate-500">Recommended by {item.recommendedByTeacher?.user?.name || "Staff record unavailable"} · Parent responses: {item.parentResponses.length}</p>
        {item.parentResponses.map((response) => <div key={response.id} className="mt-2 rounded-lg bg-slate-50 p-3 text-xs"><b>{response.guardian?.user?.name || "Parent"}: {response.response}</b>{response.message ? <p className="mt-1">{response.message}</p> : null}<p className="mt-1 text-slate-400">{response.createdAt.toLocaleString("en-GB")}</p></div>)}
        {pending && <div className="mt-4 grid gap-3 border-t pt-4">
          {item.status === "PENDING_REVIEW" && <form action={requestProgressionParentResponseAction}><input type="hidden" name="progressionId" value={item.id}/><button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Send proposal to parent</button></form>}
          <form action={decideLearnerProgressionAction} className="grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="progressionId" value={item.id}/>
            <label className="text-xs font-semibold text-slate-700">Decision reason <textarea name="reason" className="mt-1 min-h-16 w-full rounded-lg border p-2 text-sm" placeholder="Required for no response, discussion request, or rejection." /></label>
            <label className="text-xs font-semibold text-slate-700">Override reason <textarea name="overrideReason" className="mt-1 min-h-16 w-full rounded-lg border p-2 text-sm" placeholder="Required if parent disagreed and school approves anyway." /></label>
            <div className="flex flex-wrap gap-2 sm:col-span-2"><button name="decision" value="APPROVE" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Approve and enrol</button><button name="decision" value="REJECT" className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700">Reject</button></div>
          </form>
          {item.status === "PENDING_REVIEW" && <form action={returnProgressionForRevisionAction} className="flex flex-wrap gap-2"><input type="hidden" name="progressionId" value={item.id}/><input name="reason" required placeholder="Reason for returning to teacher" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"/><button className="rounded-lg border px-4 py-2 text-sm font-semibold">Return for revision</button></form>}
          {latest?.response === "DISAGREE" && <p className="text-xs font-semibold text-amber-700">Parent disagreed. An override reason is required to approve.</p>}
        </div>}
        {item.completedAt && <p className="mt-3 text-xs text-slate-500">Decision: {item.finalDecision} · {item.approvedAt?.toLocaleString("en-GB")} · {item.approvalReason || item.overrideReason || "No additional reason recorded"}</p>}
      </article>;
    })}</div>
  </div>;
}
