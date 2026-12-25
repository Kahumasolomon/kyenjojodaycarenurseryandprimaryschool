import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { submitProgressionParentResponseAction } from "@/app/progressions/actions";

export const dynamic = "force-dynamic";

export default async function ParentProgressionsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");
  const guardian = await prisma.guardianProfile.findUnique({
    where: { userId: user.id },
    include: {
      learners: {
        include: {
          learner: {
            include: {
              progressions: {
                include: {
                  sourceAcademicYear: true,
                  targetAcademicYear: true,
                  parentResponses: {
                    where: { userId: user.id },
                    orderBy: { createdAt: "asc" },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!guardian) return <p className="p-6 text-sm text-rose-700">Parent profile not found. Please contact the school office.</p>;
  const cases = guardian.learners.flatMap((link) => link.learner.progressions.map((item) => ({ ...item, learner: link.learner }))).sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());
  return <main className="mx-auto max-w-3xl space-y-5 px-3 py-5 sm:px-4 sm:py-6"><header><h1 className="break-words text-2xl font-bold text-slate-900">Promotion and repeating proposals</h1><p className="mt-1 text-sm text-slate-600">Review each proposal, ask to discuss it, or record your response. Your response remains in the learner’s history.</p><Link href="/parent/messages" className="mt-2 inline-block text-xs font-semibold text-indigo-700 underline">Open Communication Centre</Link></header>
    {cases.length===0&&<p className="rounded-xl border bg-white p-5 text-sm text-slate-600">There are no progression proposals for your linked learners at the moment.</p>}
    {cases.map((item)=><details key={item.id} className="rounded-xl border bg-white p-3 shadow-sm sm:p-4"><summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 [&::-webkit-details-marker]:hidden"><div className="min-w-0 flex-1"><h2 className="break-words font-bold text-slate-900"><Link href={"/parent#learner-" + item.learner.id} className="text-indigo-700 hover:underline">{item.learner.firstName} {item.learner.lastName}</Link></h2><p className="break-words text-xs text-slate-500">Current: {item.sourceClassLevel} · Proposed: {item.proposedClassLevel} · Academic year: {item.targetAcademicYear.name}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{item.status.replaceAll("_"," ")}</span></summary><p className="mt-3 text-sm"><b>{item.recommendationType==="REPEAT"?"Repeating":"Promotion"} proposal:</b> {item.recommendationReason}</p>{item.earlyPromotion && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">This is an early promotion request before Term 3. It cannot be completed until the Class Teacher, Admin and Head Teacher have each confirmed with their own password.</p>}{item.parentResponseDeadline&&item.status==="PENDING_PARENT_RESPONSE"&&<p className="mt-1 text-xs text-slate-500">Please respond by {item.parentResponseDeadline.toLocaleString("en-GB", { timeZone: "Africa/Kampala", dateStyle: "medium", timeStyle: "short" }) + " (Uganda time)"}.</p>}
      {item.parentResponses.map((r)=><p key={r.id} className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">Your response: <b>{r.response}</b>{r.message?" · "+r.message:""} · {r.createdAt.toLocaleDateString("en-GB")}</p>)}
      {["PENDING_PARENT_RESPONSE","PARENT_RESPONDED"].includes(item.status)&&item.parentResponses.length===0&&item.parentResponseDeadline&&item.parentResponseDeadline>new Date()&&<form action={submitProgressionParentResponseAction} className="mt-4 space-y-2 border-t pt-3"><input type="hidden" name="progressionId" value={item.id}/><label className="block text-xs font-semibold">Your response<select name="response" required className="mt-1 w-full rounded-lg border p-2 text-sm"><option value="AGREE">I agree with the proposal</option><option value="DISAGREE">I disagree with the proposal</option><option value="DISCUSS">I would like to discuss this with the school</option></select></label><label className="block text-xs font-semibold">Message (optional)<textarea name="message" maxLength={2000} className="mt-1 min-h-24 w-full rounded-lg border p-2 text-sm" placeholder="Add a note for the school."/></label><button className="min-h-11 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white sm:w-auto">Submit response</button></form>}
      {["PENDING_PARENT_RESPONSE","PARENT_RESPONDED"].includes(item.status)&&item.parentResponses.length===0&&item.parentResponseDeadline&&item.parentResponseDeadline<=new Date()&&<p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">The 24-hour response period has ended. The school may now complete its review.</p>}
      {item.status==="APPROVED"&&<div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><p className="font-semibold">Final decision: {item.finalDecision?.replaceAll("_"," ")} · Class: {item.finalClassLevel}</p>{item.approvalReason&&<p className="mt-1">School explanation: {item.approvalReason}</p>}{item.overrideReason&&<p className="mt-1">Reason for differing from the parent response: {item.overrideReason}</p>}</div>}
      {item.status==="REJECTED"&&<div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800"><p className="font-semibold">The school did not approve this proposal.</p>{item.approvalReason&&<p className="mt-1">Explanation: {item.approvalReason}</p>}</div>}
    </details>)}
  </main>;
}
