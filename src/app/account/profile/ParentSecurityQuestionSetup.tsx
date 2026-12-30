"use client";

import { useFormState } from "react-dom";
import { saveParentSecurityQuestionsAction, type SecurityQuestionSetupState } from "./actions";

const initial: SecurityQuestionSetupState = { error: null, success: false };

export default function ParentSecurityQuestionSetup({ questionOne, questionTwo, promptOne, promptTwo }: {
  questionOne: string; questionTwo: string; promptOne: string; promptTwo: string;
}) {
  const [state, formAction] = useFormState(saveParentSecurityQuestionsAction, initial);
  return (
    <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-slate-900">Set up forgotten-password recovery</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">Answer these two questions now. If you forget your password, the school will first verify your learner and registered guardian details, then ask these questions. Your answers are stored securely as one-way hashes.</p>
      <form action={formAction} className="mt-4 space-y-4">
        <input type="hidden" name="questionOne" value={questionOne} />
        <input type="hidden" name="questionTwo" value={questionTwo} />
        <label className="block text-sm font-medium text-slate-700">{promptOne}
          <input name="answerOne" required minLength={3} maxLength={100} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="block text-sm font-medium text-slate-700">{promptTwo}
          <input name="answerTwo" required minLength={3} maxLength={100} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
        {state.success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Your two recovery questions have been saved. Keep your answers private and remember the exact wording you used.</p>}
        <button type="submit" disabled={state.success} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Save recovery questions</button>
      </form>
    </section>
  );
}
