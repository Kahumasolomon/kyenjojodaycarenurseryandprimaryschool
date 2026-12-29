import Link from "next/link";
import ParentRegistrationForm from "./ParentRegistrationForm";
import { school } from "@/lib/content";

export default function ParentRegistrationPage() {
  return (
    <main className="mx-auto min-h-[70dvh] max-w-xl px-3 py-8 sm:px-4 sm:py-12">
      <h1 className="font-serif text-2xl font-bold text-primary">Register as a Parent</h1>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{school.motto}</p>
      <p className="mb-6 mt-2 text-sm text-gray-600">Create access to your child’s school information and communication. You must use the parent name and contact number already recorded by the school.</p>
      <ParentRegistrationForm />
      <p className="mt-5 text-center text-sm"><Link href="/login" className="text-primary underline">Back to login</Link></p>
    </main>
  );
}
