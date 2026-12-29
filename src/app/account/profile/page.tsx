import Link from "next/link";
import { randomInt } from "crypto";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import ProfilePhotoManager from "./ProfilePhotoManager";
import ParentSecurityQuestionSetup from "./ParentSecurityQuestionSetup";
import { PARENT_SECURITY_QUESTIONS, getParentSecurityQuestionPrompt } from "@/lib/parent-security-questions";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "LEARNER") redirect("/login");

  const questionPair = user.role === "PARENT" && !user.securityQuestionOne && !user.securityQuestionTwo
    ? (() => {
        const first = randomInt(PARENT_SECURITY_QUESTIONS.length);
        let second = randomInt(PARENT_SECURITY_QUESTIONS.length - 1);
        if (second >= first) second += 1;
        return [PARENT_SECURITY_QUESTIONS[first], PARENT_SECURITY_QUESTIONS[second]] as const;
      })()
    : null;

  const guardian = user.role === "PARENT"
    ? await prisma.guardianProfile.findUnique({
        where: { userId: user.id },
        include: {
          learners: {
            include: {
              learner: {
                select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true },
              },
            },
          },
        },
      })
    : null;

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-3 py-6 sm:px-5 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">My account</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Profile settings</h1>
        <p className="mt-1 text-sm text-slate-600">Your registered identity details are managed by the school. You can update your profile photo and password.</p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-bold text-slate-900">Registered account details</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><dt className="text-xs font-medium text-slate-500">Full name</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-900">{user.name}</dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Login email</dt><dd className="mt-1 break-all text-sm font-semibold text-slate-900">{user.email}</dd></div>
          {guardian && <div><dt className="text-xs font-medium text-slate-500">Registered contact number</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{guardian.phone || "Not recorded"}</dd></div>}
          {guardian && <div><dt className="text-xs font-medium text-slate-500">Relationship</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{guardian.relationship || "Not specified"}</dd></div>}
        </dl>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">For safety and accurate school records, parents cannot edit their registered name, login email, phone number or relationship here. Contact Admin if any of these details need correction. Admin can edit, deactivate, reactivate or remove login access.</p>
        {user.role === "PARENT" && <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/parent/change-password" className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Change password</Link>
          <Link href="/parent" className="inline-flex min-h-10 items-center rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary">Parent portal and add child</Link>
        </div>}
      </section>

      <ProfilePhotoManager userId={user.id} name={user.name} currentPhotoUrl={user.photoUrl} />
      {user.role === "PARENT" && questionPair && <ParentSecurityQuestionSetup
        questionOne={questionPair[0].id}
        questionTwo={questionPair[1].id}
        promptOne={questionPair[0].prompt}
        promptTwo={questionPair[1].prompt}
      />}
      {user.role === "PARENT" && user.securityQuestionOne && user.securityQuestionTwo && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <h2 className="font-bold">Password recovery questions are set up</h2>
          <p className="mt-1">Your account has two security questions configured for forgotten-password recovery.</p>
        </section>
      )}

      {guardian && <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-bold text-slate-900">Linked children</h2>
        {guardian.learners.length ? <ul className="mt-3 space-y-2">
          {guardian.learners.map(({ learner }) => <li key={learner.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <p className="font-semibold text-slate-900">{learner.firstName} {learner.lastName}</p>
            <p className="text-xs text-slate-600">{learner.admissionNo} · {learner.classLevel}{learner.stream ? " " + learner.stream : ""}</p>
          </li>)}
        </ul> : <p className="mt-2 text-sm text-slate-600">No learners are currently linked to this account.</p>}
      </section>}
    </main>
  );
}
