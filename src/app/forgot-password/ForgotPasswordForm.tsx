"use client";

import { useEffect } from "react";
import { useFormState } from "react-dom";
import {
  verifyParentRecoveryAnswersAction,
  verifyParentRecoveryDetailsAction,
  type RecoveryAnswersState,
  type RecoveryDetailsState,
} from "./actions";

const detailsInitial: RecoveryDetailsState = { error: null };
const answersInitial: RecoveryAnswersState = { error: null };

export default function ForgotPasswordForm() {
  const [details, verifyDetails] = useFormState(verifyParentRecoveryDetailsAction, detailsInitial);
  const [answers, verifyAnswers] = useFormState(verifyParentRecoveryAnswersAction, answersInitial);

  useEffect(() => {
    if (answers.resetToken) {
      window.location.assign("/reset-password?token=" + encodeURIComponent(answers.resetToken));
    }
  }, [answers.resetToken]);

  return (
    <div className="mt-6 space-y-5">
      {!details.challengeToken && (
        <form action={verifyDetails} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-semibold text-slate-900">Step 1: Verify your learner and parent details</h2>
          <p className="text-sm leading-6 text-slate-600">Enter the information recorded in the learner's school admission and guardian records.</p>
          <label className="block text-sm font-medium text-slate-700">Learner admission number
            <input name="admissionNo" required autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Learner date of birth
            <input name="dateOfBirth" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Registered parent / guardian full name
            <input name="parentName" required autoComplete="name" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Registered parent phone number
            <input name="phone" type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" required autoComplete="tel" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          {details.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{details.error}</p>}
          <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Verify details</button>
        </form>
      )}

      {details.challengeToken && details.questionOne && details.questionTwo && (
        <form action={verifyAnswers} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-semibold text-slate-900">Step 2: Answer your recovery questions</h2>
          <p className="text-sm leading-6 text-slate-600">These are the two questions assigned to your parent account during registration. Both answers must be correct.</p>
          <input type="hidden" name="challengeToken" value={details.challengeToken} />
          <label className="block text-sm font-medium text-slate-700">{details.questionOne}
            <input name="answerOne" required minLength={3} maxLength={100} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">{details.questionTwo}
            <input name="answerTwo" required minLength={3} maxLength={100} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          {answers.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{answers.error}</p>}
          <button type="submit" disabled={Boolean(answers.resetToken)} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Verify answers</button>
        </form>
      )}
      <p className="text-xs leading-5 text-slate-500">If you cannot access the registered phone details or cannot answer your recovery questions, contact the school office for identity verification. Recovery does not create a new account or change your linked children.</p>
    </div>
  );
}
