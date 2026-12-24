import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { submitLearnerProgressionRecommendationAction, requestProgressionParentResponseAction, decideLearnerProgressionAction, reviseReturnedProgressionAction } from "@/app/progressions/actions";
import Link from "next/link";
import { getCurrentClassTermThreeState } from "@/lib/academic-terms";

export const dynamic = "force-dynamic";
const classes = ["Daycare","Baby Class","Middle Class","Top Class","P1","P2","P3","P4","P5","P6","P7"];

export default async function TeacherProgressionsPage({ searchParams }: { searchParams?: { error?: string; learnerId?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, include: { classTeacherAssignment: true } });
  if (!teacher || (!teacher.isHeadTeacher && !teacher.classTeacherAssignment)) redirect("/teacher/learners");
  const currentYear = await prisma.academicYear.findFirst({ where: { isCurrent: true } });
  const years = currentYear ? await prisma.academicYear.findMany({ where: { name: { gt: currentYear.name } }, orderBy: { name: "asc" } }) : [];
  const progressionGate = teacher.classTeacherAssignment && !teacher.isHeadTeacher
    ? await getCurrentClassTermThreeState(teacher.classTeacherAssignment.classLevel, teacher.classTeacherAssignment.stream)
    : null;
  const hasClassTeacherRole = !!teacher.classTeacherAssignment && !teacher.isHeadTeacher;
  const canRecommend = hasClassTeacherRole && !!progressionGate?.eligible;
  const learners = canRecommend ? await prisma.learnerProfile.findMany({
    where: { status: "ACTIVE", classLevel: teacher.classTeacherAssignment!.classLevel, ...(teacher.classTeacherAssignment!.stream ? { stream: teacher.classTeacherAssignment!.stream } : {}), ...(searchParams?.learnerId ? { id: searchParams.learnerId } : {}) },
    select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true },
    orderBy: { firstName: "asc" },
  }) : [];
  const where = teacher.isHeadTeacher ? {} : { recommendedByTeacherId: teacher.id };
  const cases = await prisma.learnerProgression.findMany({
    where,
    include: { learner: { select: { id: true, firstName: true, lastName: true, admissionNo: true } }, targetAcademicYear: true, parentResponses: { orderBy: { createdAt: "asc" } }, events: { orderBy: { createdAt: "desc" }, take: 3 } },
    orderBy: { createdAt: "desc" },
  });
  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Learner progression</h1><p className="mt-1 text-sm text-slate-600">{teacher.isHeadTeacher ? "School-wide review and approval." : "Recommend promotion or repeating for learners in your assigned class. Final approval is handled by Admin or the Head Teacher."}</p></div>{teacher.isHeadTeacher && <Link href="/admin/settings/academic-years" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700">Manage academic terms</Link>}</header>
    {searchParams?.error === "term-results-incomplete" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Progression is locked until Term 3 is completed and your class results have been submitted and verified.</p>}
    {searchParams?.error === "next-class-only" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Promotion must be to the immediately next class only. Skipping classes is not allowed. If the learner is not ready to advance, choose Repeat current class.</p>}
    {searchParams?.error === "no-parent-account" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">No linked parent app account was found. The proposal was not sent and remains awaiting review. Ask Admin to link the parent account before retrying.</p>}
    {searchParams?.error === "decision-conflict" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The decision could not be completed. Check the learner’s target-year enrolment and progression history before retrying.</p>}
    {searchParams?.error === "response-window-open" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The 24-hour parent response period is still open. Wait for it to end unless the latest parent response is agreement.</p>}
    {searchParams?.error === "decision-reason-required" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Enter a reason before approving without parent agreement or rejecting the recommendation.</p>}
    {searchParams?.error === "override-reason-required" && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">A parent disagreed. Enter an override reason to explain the school's decision.</p>}
    {hasClassTeacherRole && <section className="rounded-xl border bg-white p-4 sm:p-5"><h2 className="font-bold text-slate-900">Submit a recommendation</h2>{!canRecommend ? <p className="mt-2 text-sm text-amber-700">Promotion and repeating are disabled. Term 3 must be completed and your class results must be submitted and verified first.</p> : !currentYear || !years.length ? <p className="mt-2 text-sm text-amber-700">Set up a future academic year before submitting recommendations.</p> : <div className="mt-3 space-y-4">{learners.map((learner) => <form key={learner.id} action={submitLearnerProgressionRecommendationAction} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
      <input type="hidden" name="learnerId" value={learner.id}/>
      <div className="sm:col-span-2"><Link href={"/teacher/learners/" + learner.id} className="font-semibold text-indigo-700">{learner.firstName} {learner.lastName}</Link><p className="text-xs text-slate-500">{learner.admissionNo} · {learner.classLevel} {learner.stream || ""}</p></div>
      <label className="text-xs font-semibold">Target academic year<select name="targetYearId" required className="mt-1 w-full rounded-lg border p-2 text-sm">{years.map((year)=><option key={year.id} value={year.id}>{year.name}</option>)}</select></label>
      <label className="text-xs font-semibold">Recommendation<select name="recommendationType" className="mt-1 w-full rounded-lg border p-2 text-sm"><option value="PROMOTE">Promote</option><option value="REPEAT">Repeat current class</option></select></label>
      <label className="text-xs font-semibold">Proposed class (promotion must be to the next class)<select name="proposedClassLevel" required defaultValue={classes[Math.min(classes.indexOf(learner.classLevel)+1,classes.length-1)]} className="mt-1 w-full rounded-lg border p-2 text-sm">{classes.map((c)=><option key={c} value={c}>{c}</option>)}</select></label>
      <label className="text-xs font-semibold">Proposed stream<input name="proposedStream" defaultValue={learner.stream || ""} className="mt-1 w-full rounded-lg border p-2 text-sm"/></label>
      <label className="text-xs font-semibold sm:col-span-2">Reason<textarea name="reason" required maxLength={2000} className="mt-1 min-h-16 w-full rounded-lg border p-2 text-sm" placeholder="Explain the recommendation for this learner."/></label>
      <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white sm:col-span-2">Submit recommendation</button>
    </form>)}</div>}</section>}
    <section className="space-y-3"><h2 className="font-bold text-slate-900">{teacher.isHeadTeacher ? "School-wide cases" : "Your submitted recommendations"}</h2>{cases.length === 0 && <p className="rounded-xl border bg-white p-4 text-sm text-slate-600">No progression cases to show.</p>}
    {cases.map((item)=>{const pending=["PENDING_REVIEW","PENDING_PARENT_RESPONSE","PARENT_RESPONDED"].includes(item.status);return <article key={item.id} className="rounded-xl border bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><div><Link href={"/teacher/learners/" + item.learner.id} className="font-bold text-indigo-700 hover:underline">{item.learner.firstName} {item.learner.lastName}</Link><p className="text-xs text-slate-500">{item.learner.admissionNo} · {item.sourceClassLevel} → {item.proposedClassLevel} · {item.targetAcademicYear.name}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{item.status.replaceAll("_"," ")}</span></div><p className="mt-2 text-sm">{item.recommendationReason}</p>{item.status === "RETURNED" && item.events[0]?.reason && <p className="mt-1 text-xs text-amber-700">Returned with note: {item.events[0].reason}</p>}{item.parentResponses.map((r)=><p key={r.id} className="mt-2 text-xs text-slate-600">Parent: {r.response}{r.message ? " · "+r.message : ""}</p>)}
    {!teacher.isHeadTeacher && item.status === "RETURNED" && <form action={reviseReturnedProgressionAction} className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2"><input type="hidden" name="progressionId" value={item.id}/><select name="recommendationType" className="rounded-lg border p-2 text-sm"><option value="PROMOTE">Promotion</option><option value="REPEAT">Repeat</option></select><select name="proposedClassLevel" className="rounded-lg border p-2 text-sm">{classes.map((c)=><option key={c} value={c}>{c}</option>)}</select><input name="proposedStream" placeholder="Stream (optional)" className="rounded-lg border p-2 text-sm"/><textarea name="reason" required placeholder="Revised recommendation reason" className="rounded-lg border p-2 text-sm"/><button className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Resubmit revised recommendation</button></form>}{teacher.isHeadTeacher && pending && item.recommendedByTeacherId !== teacher.id && <div className="mt-3 space-y-2">{item.status === "PENDING_REVIEW" && <form action={requestProgressionParentResponseAction}><input type="hidden" name="progressionId" value={item.id}/><button className="rounded-lg border px-3 py-2 text-xs font-semibold">Request parent response</button></form>}{item.status !== "PENDING_REVIEW" && <form action={decideLearnerProgressionAction} className="grid gap-2 sm:grid-cols-2"><input type="hidden" name="progressionId" value={item.id}/><textarea name="reason" placeholder="Decision reason (required if no parent agreement)" className="rounded-lg border p-2 text-sm"/><textarea name="overrideReason" placeholder="Override reason if parent disagrees" className="rounded-lg border p-2 text-sm"/><button name="decision" value="APPROVE" className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white">Approve and enrol</button><button name="decision" value="REJECT" className="rounded-lg border border-rose-300 px-3 py-2 text-sm text-rose-700">Reject</button></form>}{item.parentResponses.some((r)=>r.response==="DISAGREE")&&<p className="text-xs font-semibold text-amber-700">A parent disagreed; an override reason is mandatory.</p>}</div>}
    </article>})}</section>
  </div>;
}
