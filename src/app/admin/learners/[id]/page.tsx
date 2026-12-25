import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import PrintModal from "@/components/admin/PrintModal";
import DeleteButton from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

export default async function LearnerProfilePage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const settings = await getPublicSettings();

  const learner = await prisma.learnerProfile.findUnique({
    where: { id: params.id },
    include: {
      user: true,
      admissionAcademicYear: true,
      admissionTerm: true,
      invoices: { include: { payments: true } },
      marks: { include: { subject: true, exam: true } },
      attendances: { orderBy: { date: "desc" }, take: 5 },
      gateLogs: { include: { collector: true }, orderBy: { timestamp: "desc" }, take: 5 },
      guardians: { include: { guardian: { include: { user: true } } } },
      collectors: { include: { collector: true } },
      progressions: { include: { sourceAcademicYear: true, targetAcademicYear: true, parentResponses: { orderBy: { createdAt: "asc" } }, events: { orderBy: { createdAt: "desc" } }, approvedByUser: { select: { name: true } } }, orderBy: { createdAt: "desc" } }
    }
  });

  if (!learner) notFound();

  // Calculate Fees
  const totalBilled = learner.invoices.reduce((sum, inv) => sum + inv.amount, 0);
  const totalPaid = learner.invoices.reduce((sum, inv) => sum + inv.payments.reduce((s, p) => s + p.amount, 0), 0);
  const balance = totalBilled - totalPaid;

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6 pb-12">
      
      {/* HEADER / BREADCRUMBS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-gray-500">
          <Link href="/admin/learners" className="hover:text-primary transition">Learners</Link>
          <span>/</span>
          <span className="font-semibold text-gray-800">Profile</span>
        </div>
        <Link href="/admin/learners" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1">
          &larr; Back to List
        </Link>
      </div>

      {/* PROFILE HEADER CARD */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-primary h-24 sm:h-32 relative"></div>
        <div className="min-w-0 px-4 pb-6 sm:px-8">
          <div className="flex flex-col sm:flex-row gap-6 -mt-12 sm:-mt-16 relative">
            
            {/* Photo */}
            <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-2xl border-4 border-white bg-gray-100 shadow-md overflow-hidden shrink-0">
              {learner.photoUrl ? (
                <img src={learner.photoUrl} alt="Photo" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No Photo</div>
              )}
            </div>

            {/* Name & Basic Info */}
            <div className="min-w-0 flex-1 pt-2 sm:pt-16 sm:pl-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="flex min-w-0 flex-wrap items-center gap-2 break-words text-2xl font-bold text-gray-900 sm:text-3xl">
                    {learner.firstName} {learner.middleName} {learner.lastName}
                    {learner.medicalAlert && <span className="text-red-500 text-xl" title={learner.medicalAlert}>⚠️</span>}
                  </h1>
                  <p className="mt-1 break-words text-sm font-semibold text-gray-500">
                    {learner.admissionNo} • {learner.classLevel} {learner.stream} • {learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}
                  </p>
                </div>
                
                {/* Status Badge */}
                <div>
                  {learner.status === "ACTIVE" && <span className="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold tracking-wide">ACTIVE</span>}
                  {learner.status === "SUSPENDED" && <span className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-bold tracking-wide">SUSPENDED</span>}
                  {learner.status === "TRANSFERRED" && <span className="inline-block bg-gray-200 text-gray-800 px-3 py-1 rounded-full text-xs font-bold tracking-wide">TRANSFERRED</span>}
                  {learner.status === "GRADUATED" && <span className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-bold tracking-wide">GRADUATED</span>}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap gap-2">
                <Link href={`/admin/learners/${learner.id}/edit`} className="min-h-11 rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition shadow-sm">
                  Edit Profile
                </Link>
                <PrintModal title="Learner Form" type="filled" learner={learner} buttonStyle="primary" buttonText="Print Form" logoPath={settings.logo_path} motto={settings.motto} schoolName={settings.school_name} location={settings.location} phone={settings.phone} email={settings.email} />
                <Link href={`/admin/learners/${learner.id}/id-card`} className="min-h-11 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm">
                  ID Card
                </Link>
                <Link href={`/reports/${learner.id}`} className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm">
                  Report Card
                </Link>
                <div className="ml-auto flex items-center">
                  <DeleteButton id={learner.id} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MEDICAL ALERT */}
      {learner.medicalAlert && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm">
          <div className="flex min-w-0 items-start gap-3">
            <div className="bg-red-100 text-red-600 rounded-full p-2">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-red-800 uppercase tracking-wide">Medical Alert</h3>
              <p className="break-words text-red-700 font-medium">{learner.medicalAlert}</p>
            </div>
          </div>
        </div>
      )}

      {/* DETAILS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* PERSONAL DETAILS */}
        <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-primary mb-4 border-b pb-2">Personal Details</h2>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span className="text-gray-500">Application Date:</span> <span className="break-words text-right font-semibold text-gray-800">{new Date(learner.applicationDate).toLocaleDateString()}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Admission Date:</span> <span className="font-semibold text-gray-800">{new Date(learner.admissionDate).toLocaleDateString()}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Admission Academic Period:</span> <span className="break-words text-right font-semibold text-gray-800">{learner.admissionAcademicYear ? learner.admissionAcademicYear.name + (learner.admissionTerm ? " · " + learner.admissionTerm.name : "") : "Not linked to a configured calendar"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Date of Birth:</span> <span className="font-semibold text-gray-800">{learner.dateOfBirth ? new Date(learner.dateOfBirth).toLocaleDateString() : "N/A"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Sex:</span> <span className="font-semibold text-gray-800">{learner.sex || "N/A"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Nationality:</span> <span className="font-semibold text-gray-800">{learner.nationality || "N/A"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Religion:</span> <span className="font-semibold text-gray-800">{learner.religion || "N/A"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">House/Team:</span> <span className="font-semibold text-gray-800">{learner.house || "N/A"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Bus Route:</span> <span className="font-semibold text-gray-800">{learner.busRoute || "N/A"}</span></div>
          </div>
        </div>

        {/* FEES SUMMARY */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-primary mb-4 border-b pb-2">Fees Summary</h2>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-gray-500">Total Billed:</span>
              <span className="font-semibold">{totalBilled.toLocaleString()} UGX</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Total Paid:</span>
              <span className="font-semibold text-green-600">{totalPaid.toLocaleString()} UGX</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-lg font-bold">
              <span>Balance:</span>
              <span className={balance > 0 ? "text-red-600" : "text-green-600"}>
                {balance.toLocaleString()} UGX
              </span>
            </div>
            <div className="mt-4">
              <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">Recent Invoices</h3>
              {learner.invoices.slice(0, 3).map(inv => (
                <div key={inv.id} className="flex flex-wrap justify-between gap-2 rounded bg-gray-50 p-2 text-xs mb-1">
                  <span>{inv.term}</span>
                  <span className="font-semibold">{inv.amount.toLocaleString()} UGX</span>
                </div>
              ))}
              {learner.invoices.length === 0 && <p className="text-xs text-gray-500">No invoices yet.</p>}
            </div>
          </div>
        </div>

        {/* PARENTS / GUARDIANS */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-primary mb-4 border-b pb-2">Parent / Guardian Details</h2>
          <div className="space-y-4 text-sm">
            {learner.fatherName && (
              <div>
                <p className="font-semibold text-gray-800">Father</p>
                <p className="break-words text-gray-600">{learner.fatherName} • {learner.fatherPhone}</p>
              </div>
            )}
            {learner.motherName && (
              <div>
                <p className="font-semibold text-gray-800">Mother</p>
                <p className="break-words text-gray-600">{learner.motherName} • {learner.motherPhone}</p>
              </div>
            )}
            
            <div className="mt-4 pt-4 border-t">
              <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">Linked System Accounts</h3>
              {learner.guardians.length === 0 ? (
                <p className="text-xs text-gray-500">No parent logins linked yet.</p>
              ) : (
                learner.guardians.map(g => (
                  <div key={g.guardianId} className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded bg-gray-50 p-2 mb-1">
                    <span className="font-semibold">{g.guardian.user ? <Link href={`/admin/parents/${g.guardian.id}`} className="text-indigo-700 hover:underline">{g.guardian.user.name}</Link> : "Unknown"}</span>
                    <span className="break-all text-xs font-semibold text-green-600">{g.guardian.user?.email}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RECENT GRADES */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-primary mb-4 border-b pb-2">Recent Grades</h2>
          <div className="space-y-2">
            {learner.marks.slice(0, 5).map(mark => (
              <div key={mark.id} className="flex justify-between items-center bg-gray-50 p-2 rounded text-sm">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-gray-800">{mark.subject.name}</p>
                  <p className="text-[10px] text-gray-500">{mark.exam.name}</p>
                </div>
                <span className="font-bold text-primary">{mark.score}/100</span>
              </div>
            ))}
            {learner.marks.length === 0 && <p className="text-sm text-gray-500">No grades entered yet.</p>}
          </div>
        </div>

      </div>

      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div><h2 className="text-lg font-bold text-primary">Promotion and repeating history</h2><p className="text-xs text-gray-500">Recommendations, parent responses and final school decisions.</p></div>
          <Link href="/admin/progressions" className="text-xs font-semibold text-indigo-700 hover:underline">Open progression register</Link>
        </div>
        {learner.progressions.length === 0 ? <p className="text-sm text-gray-500">No progression history recorded.</p> : <div className="space-y-3">
          {learner.progressions.map((item) => <article key={item.id} className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex flex-wrap justify-between gap-2"><b className="text-sm">{item.recommendationType === "REPEAT" ? "Repeating" : "Promotion"} · {item.targetAcademicYear.name}</b><span className="text-xs font-semibold text-gray-600">{item.status.replaceAll("_"," ")}</span></div>
            <p className="mt-1 text-xs text-gray-600">{item.sourceClassLevel} → {item.proposedClassLevel} · {item.recommendationReason}</p>
            {item.parentResponses.map((response) => <p key={response.id} className="mt-2 text-xs text-indigo-800">Parent response: {response.response}{response.message ? " · " + response.message : ""}</p>)}
            {item.finalDecision && <p className="mt-2 text-xs font-semibold text-emerald-800">Final: {item.finalDecision.replaceAll("_"," ")} · {item.finalClassLevel || "No class assigned"} · Approved by {item.approvedByUser?.name || "School reviewer"}</p>}
            {item.approvalReason && <p className="mt-1 text-xs text-gray-600">Decision reason: {item.approvalReason}</p>}
            {item.overrideReason && <p className="mt-1 text-xs text-amber-800">Parent disagreement override: {item.overrideReason}</p>}
            {item.conversationId && <Link href={`/messages/${item.conversationId}`} className="mt-2 inline-block text-xs font-semibold text-indigo-700 underline">Related conversation</Link>}
          </article>)}
        </div>}
      </section>
    </div>
  );
}