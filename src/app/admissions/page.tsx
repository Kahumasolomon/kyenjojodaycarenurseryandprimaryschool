import PageHeader from "@/components/PageHeader";
import AdmissionApplicationForm from "./AdmissionApplicationForm";
import ResumeAdmissionApplication from "./ResumeAdmissionApplication";
import { prisma } from "@/lib/db";
import { createHash } from "crypto";

export const dynamic = "force-dynamic";

export default async function AdmissionsPage({ searchParams }: { searchParams: { applicationNo?: string; key?: string } }) {
  let existing: Record<string,string> | undefined;
  let invalid = false;
  if (searchParams.applicationNo || searchParams.key) {
    const applicationNo = searchParams.applicationNo || "";
    const key = searchParams.key || "";
    const application = await prisma.admissionApplication.findUnique({ where: { applicationNo } });
    const digest = createHash("sha256").update(key).digest("hex");
    if (!application || application.status !== "PENDING" || application.expiresAt <= new Date() || application.accessTokenHash !== digest) invalid = true;
    else existing = { ...(application.data as Record<string,string>), photoUrl: application.photoUrl };
  }
  return (
    <main id="main">
      <PageHeader title="Admissions & Enquiries" description="Start your child's admission application online." />
      <div className="mx-auto w-full max-w-4xl px-3 py-5 sm:px-6 sm:py-10">
        {(!searchParams.applicationNo || invalid) && <ResumeAdmissionApplication />}
        <div className="mb-5 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:mb-6 sm:p-5">
          <h2 className="font-bold text-primary">Apply from home, then visit the school</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">Complete the application, print or save your application PDF, and bring it to the school office with the supporting documents for verification. Submitting this form does not guarantee admission.</p>
          <p className="mt-2 text-xs text-gray-600">You will receive a temporary application number and a private access code. Keep both safe to return and edit your application.</p>
        </div>
        {invalid && <div role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">We could not verify this application, or it has expired or is no longer pending. Check both details above or contact the school office for assistance.</div>}
        {!invalid && <AdmissionApplicationForm key={searchParams.applicationNo || "new"} existing={existing} applicationNo={searchParams.applicationNo} accessCode={searchParams.key} />}
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 sm:mt-6">
          <h3 className="font-semibold">Admission requirements</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5"><li>Birth certificate (copy)</li><li>Previous school report, if applicable</li><li>Printed application form and any other documents requested by the school</li></ul>
        </div>
      </div>
    </main>
  );
}
