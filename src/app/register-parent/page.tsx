import Link from "next/link";
import { randomInt } from "crypto";
import ParentRegistrationForm from "./ParentRegistrationForm";
import { school } from "@/lib/content";
import { PARENT_SECURITY_QUESTIONS } from "@/lib/parent-security-questions";

export const dynamic = "force-dynamic";

export default function ParentRegistrationPage() {
  const first = randomInt(PARENT_SECURITY_QUESTIONS.length);
  let second = randomInt(PARENT_SECURITY_QUESTIONS.length - 1);
  if (second >= first) second += 1;
  const securityQuestions = [PARENT_SECURITY_QUESTIONS[first], PARENT_SECURITY_QUESTIONS[second]] as const;

  return (
    <main className="mx-auto min-h-[70dvh] max-w-xl px-3 py-8 sm:px-4 sm:py-12">
      <h1 className="font-serif text-2xl font-bold text-primary">Register as a Parent</h1>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{school.motto}</p>
      <p className="mb-6 mt-2 text-sm text-gray-600">Create your parent portal account by matching the learner and parent details recorded during admission. A successful match activates your account immediately.</p>
      <ParentRegistrationForm securityQuestions={securityQuestions.map(({ id, prompt }) => ({ id, prompt }))} />
      <p className="mt-5 text-center text-sm"><Link href="/login" className="text-primary underline">Back to login</Link></p>
    </main>
  );
}
