import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function VerifyReportPage({ params }: { params: { token: string } }) {
  const record = await prisma.reportCardRecord.findUnique({
    where: { verificationToken: params.token },
    include: {
      learner: { select: { firstName: true, middleName: true, lastName: true, admissionNo: true } },
      academicTerm: { include: { academicYear: { select: { name: true } } } },
    },
  });

  const valid = !!record && record.verificationStatus === "ISSUED" && !!record.issuedAt && !record.revokedAt;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">School report verification</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Kyenjojo Day Care and Nursery School</h1>
        <div className={valid ? "mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4" : "mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4"}>
          <p className={valid ? "font-bold text-emerald-800" : "font-bold text-rose-800"}>{valid ? "Report record verified" : record?.verificationStatus === "REVOKED" || record?.revokedAt ? "This report verification has been revoked" : "Report not verified"}</p>
          <p className="mt-1 text-sm text-slate-700">{valid ? "The school confirms that an official report record was issued for the learner and academic period shown below." : "This QR code does not currently identify an active official report. Contact the school office for confirmation."}</p>
        </div>
        {record && (
          <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-slate-500">Learner</dt><dd className="mt-1 font-semibold text-slate-900">{record.learner.firstName} {record.learner.middleName || ""} {record.learner.lastName}</dd></div>
            <div><dt className="text-xs text-slate-500">Admission number</dt><dd className="mt-1 font-semibold text-slate-900">{record.learner.admissionNo}</dd></div>
            <div><dt className="text-xs text-slate-500">Class / stream</dt><dd className="mt-1 font-semibold text-slate-900">{record.classLevel}{record.stream ? " / " + record.stream : ""}</dd></div>
            <div><dt className="text-xs text-slate-500">Academic period</dt><dd className="mt-1 font-semibold text-slate-900">{record.academicTerm.academicYear.name} · {record.academicTerm.name}</dd></div>
            <div><dt className="text-xs text-slate-500">Verification status</dt><dd className="mt-1 font-semibold text-slate-900">{valid ? "Officially issued" : record.verificationStatus}</dd></div>
            <div><dt className="text-xs text-slate-500">Issue date</dt><dd className="mt-1 font-semibold text-slate-900">{record.issuedAt?.toLocaleDateString("en-GB") || "—"}</dd></div>
          </dl>
        )}
        <p className="mt-7 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-500">This page verifies the report's school record only. It does not display marks, attendance, fees or the full report. The QR code does not verify a physical signature or stamp.</p>
      </section>
    </main>
  );
}
