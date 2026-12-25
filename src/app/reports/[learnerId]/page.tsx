import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getPublicSettings, OFFICIAL_REPORT_MOTTO } from "@/lib/settings";
import ReportCardPdfDownloadButton from "../ReportCardPdfDownloadButton";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";
import { isPrimaryClass } from "@/lib/ple-grading";
import QRCode from "qrcode";
import { issueEarlyYearsReportVerificationAction, revokeEarlyYearsReportVerificationAction, saveEarlyYearsReportCommentAction, shareReportLinkWithParentsAction } from "../actions";

export const dynamic = "force-dynamic";

function formatLearnerAge(dateOfBirth: Date | null, referenceDate: Date): string {
  if (!dateOfBirth || dateOfBirth > referenceDate) return "—";
  let years = referenceDate.getFullYear() - dateOfBirth.getFullYear();
  let months = referenceDate.getMonth() - dateOfBirth.getMonth();
  if (referenceDate.getDate() < dateOfBirth.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  return years > 0 ? years + " years " + months + " months" : months + " months";
}

export default async function ReportCardPage({ params, searchParams }: { params: { learnerId: string }; searchParams?: { termId?: string; assessment?: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const academicYears = await prisma.academicYear.findMany({
    include: { terms: { orderBy: { termNumber: "asc" } } },
    orderBy: { startDate: "desc" },
  });
  const allTerms = academicYears.flatMap((year) => year.terms.map((term) => ({ ...term, academicYearName: year.name })));
  const currentTerm = await getCurrentAcademicTerm();
  const assessmentTypes = ["Beginning of Term", "Mid-Term", "End of Term"];
  const assessment = assessmentTypes.includes(searchParams?.assessment || "") ? searchParams!.assessment! : "End of Term";
  const selectedTerm = (searchParams?.termId ? allTerms.find((term) => term.id === searchParams.termId) : null)
    || allTerms.find((term) => term.id === currentTerm?.id)
    || null;
  const learner = await prisma.learnerProfile.findUnique({
    where: { id: params.learnerId },
    include: {
      marks: {
        where: selectedTerm ? { exam: { academicTermId: selectedTerm.id, name: assessment }, approvalStatus: "APPROVED" } : { id: "__no_selected_term__" },
        include: { subject: true, exam: true, teacher: { include: { user: { select: { name: true } } } } },
      },
      attendances: {
        where: selectedTerm?.startDate && selectedTerm?.endDate
          ? { date: { gte: selectedTerm.startDate, lte: selectedTerm.endDate } }
          : { id: "__no_selected_term__" },
      },
      enrollments: { where: { academicYearId: selectedTerm?.academicYearId || "__no_selected_year__" } },
      progressions: selectedTerm ? { where: { OR: [{ sourceAcademicYearId: selectedTerm.academicYearId }, { targetAcademicYearId: selectedTerm.academicYearId }] }, select: { sourceAcademicYearId: true, targetAcademicYearId: true, sourceClassLevel: true, sourceStream: true, finalClassLevel: true, finalStream: true, status: true } } : { where: { id: "__no_selected_term__" }, select: { sourceAcademicYearId: true, targetAcademicYearId: true, sourceClassLevel: true, sourceStream: true, finalClassLevel: true, finalStream: true, status: true } },
      invoices: selectedTerm ? { where: { academicYearId: selectedTerm.academicYearId, term: selectedTerm.name }, include: { payments: true } } : { where: { id: "__no_selected_term__" }, include: { payments: true } },
    },
  });
  if (!learner) notFound();
  const selectedEnrollment = learner.enrollments[0];
  const yearProgression = learner.progressions.find((item) => item.targetAcademicYearId === selectedTerm?.academicYearId && item.status === "APPROVED")
    || learner.progressions.find((item) => item.sourceAcademicYearId === selectedTerm?.academicYearId);
  const reportClassLevel = selectedEnrollment?.classLevel || (yearProgression?.targetAcademicYearId === selectedTerm?.academicYearId && yearProgression?.status === "APPROVED" ? yearProgression?.finalClassLevel : yearProgression?.sourceClassLevel) || learner.classLevel;
  const reportStream = selectedEnrollment?.stream || (yearProgression?.targetAcademicYearId === selectedTerm?.academicYearId && yearProgression?.status === "APPROVED" ? yearProgression?.finalStream : yearProgression?.sourceStream) || learner.stream;

  const currentTeacher = user.role === "TEACHER"
    ? await prisma.teacherProfile.findUnique({
        where: { userId: user.id },
        select: { isHeadTeacher: true, classTeacherAssignment: { select: { classLevel: true, stream: true } } },
      })
    : null;

  if (user.role === "TEACHER") {
    const assignment = currentTeacher?.classTeacherAssignment;
    const allowed = currentTeacher?.isHeadTeacher || (!!assignment && assignment.classLevel === reportClassLevel &&
      (!assignment.stream || assignment.stream === reportStream));
    if (!allowed) notFound();
  } else if (user.role !== "ADMIN" && user.role !== "PARENT") {
    notFound();
  }

  if (user.role === "PARENT") {
    const guardian = await prisma.guardianProfile.findUnique({
      where: { userId: user.id }, include: { learners: true },
    });
    const linked = guardian?.learners.some((item) => item.learnerId === learner.id);
    if (!linked) notFound();
  }

  const settings = await getPublicSettings();
  const primaryReport = isPrimaryClass(reportClassLevel);
  const gradingScales = await prisma.gradingScale.findMany({ where: { classGroup: primaryReport ? "PRIMARY" : "EARLY_YEARS" }, orderBy: { maxScore: "desc" } });
  const totalDays = learner.attendances.length;
  const presentDays = learner.attendances.filter((a) => a.status === "PRESENT").length;
  const absentDays = learner.attendances.filter((a) => a.status === "ABSENT").length;
  const lateDays = learner.attendances.filter((a) => a.status === "LATE").length;
  const totalScore = learner.marks.reduce((sum, mark) => sum + mark.score, 0);
  const averageScore = learner.marks.length ? (totalScore / learner.marks.length).toFixed(1) : "0.0";
  const getBand = (score: number) => gradingScales.find((item) => score >= item.minScore && score <= item.maxScore);
  const getGrade = (score: number) => getBand(score)?.grade || "—";
  const getGradeComment = (score: number) => getBand(score)?.comment?.trim() || "No grade comment configured.";
  const averageBand = getBand(Number(averageScore));
  const generatedClassComment = averageBand?.comment?.trim()
    ? "Recorded average: " + averageScore + "% (" + averageBand.grade + "). " + averageBand.comment.trim()
    : "Recorded average: " + averageScore + "% (grade " + (averageBand?.grade || "not configured") + ").";
  const generatedHeadComment = "Overall recorded performance for " + assessment.toLowerCase() + ": " + averageScore + "% — grade " + (averageBand?.grade || "not configured") + ".";
  const reportRecord = assessment === "End of Term" && selectedTerm
    ? await prisma.reportCardRecord.findUnique({
        where: { learnerId_academicTermId: { learnerId: learner.id, academicTermId: selectedTerm.id } },
      })
    : null;
  const displayedClassComment = reportRecord?.classTeacherComment || generatedClassComment;
  const displayedHeadComment = reportRecord?.headTeacherComment || generatedHeadComment;
  const canEditClassComment = user.role === "ADMIN" || (user.role === "TEACHER" && !!currentTeacher?.classTeacherAssignment
    && currentTeacher.classTeacherAssignment.classLevel === reportClassLevel
    && (!currentTeacher.classTeacherAssignment.stream || currentTeacher.classTeacherAssignment.stream === reportStream));
  const canEditHeadComment = user.role === "ADMIN" || (user.role === "TEACHER" && !!currentTeacher?.isHeadTeacher);
  const canIssueVerification = user.role === "ADMIN" || (user.role === "TEACHER" && !!currentTeacher?.isHeadTeacher);
  const verificationUrl = reportRecord?.verificationToken
    ? new URL("/reports/verify/" + reportRecord.verificationToken, process.env.NEXT_PUBLIC_SITE_URL || "https://www.kyenjojodaycarenurseryandprimaryschool.online").toString()
    : null;
  const qrDataUrl = verificationUrl && reportRecord?.verificationStatus === "ISSUED" && !reportRecord.revokedAt
    ? await QRCode.toDataURL(verificationUrl, { width: 180, margin: 1, errorCorrectionLevel: "M" }).catch(() => null)
    : null;
  const referenceDate = selectedTerm?.endDate || new Date();
  const learnerAge = formatLearnerAge(learner.dateOfBirth, referenceDate);
  const feesAmount = learner.invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const feesPaid = learner.invoices.reduce((sum, invoice) => sum + invoice.payments.reduce((paid, payment) => paid + payment.amount, 0), 0);
  const feesBalance = feesAmount - feesPaid;
  const nextTerm = selectedTerm?.endDate
    ? allTerms.filter((term) => term.startDate && term.startDate > selectedTerm.endDate!).sort((a, b) => a.startDate!.getTime() - b.startDate!.getTime())[0] || null
    : null;
  const promotedTo = yearProgression?.status === "APPROVED"
    ? yearProgression.finalClassLevel || "Approved placement recorded"
    : "Not yet approved";
  const backHref = user.role === "TEACHER" ? "/teacher/learners" : user.role === "PARENT" ? "/parent" : "/reports";

  return (
    <main className="min-h-screen bg-slate-100 px-3 py-5 sm:px-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[900px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <Link href={backHref} className="text-sm font-semibold text-indigo-700 hover:underline">← Back</Link>
          <h1 className="mt-1 text-lg font-bold text-slate-900">{assessment === "End of Term" ? "Official end-of-term report" : "Provisional performance report"}</h1>
          <p className="text-xs text-slate-600">One-page A4 document · Generated from current database records</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <form method="get" className="grid w-full grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:w-auto sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end sm:border-0 sm:bg-transparent sm:p-0">
            <label className="text-xs font-semibold text-slate-600">Academic term
              <select name="termId" defaultValue={selectedTerm?.id || ""} className="mt-1 min-h-11 w-full max-w-full rounded-lg border border-slate-300 bg-white px-2 text-sm sm:ml-2 sm:mt-0 sm:w-auto sm:max-w-[220px]">
                {allTerms.map((term) => <option key={term.id} value={term.id}>{term.academicYearName} · {term.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Assessment
              <select name="assessment" defaultValue={assessment} className="mt-1 min-h-11 w-full max-w-full rounded-lg border border-slate-300 bg-white px-2 text-sm sm:ml-2 sm:mt-0 sm:w-auto sm:max-w-[220px]">
                {assessmentTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
            <button className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold">View</button>
          </form>
          {(user.role === "ADMIN" || user.role === "TEACHER") && selectedTerm && (
            <form action={shareReportLinkWithParentsAction}>
              <input type="hidden" name="learnerId" value={learner.id} />
              <input type="hidden" name="academicTermId" value={selectedTerm.id} />
              <input type="hidden" name="assessment" value={assessment} />
              <button className="min-h-11 w-full rounded-lg border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 sm:w-auto">Send report link to parent(s)</button>
            </form>
          )}
          <ReportCardPdfDownloadButton filename={`report-card-${learner.admissionNo}.pdf`} />
        </div>
      </div>

      <style>{`
        .report-a4 { width: 794px; max-width: 100%; aspect-ratio: 210 / 297; min-height: 0; margin: 0 auto; overflow: hidden; box-sizing: border-box; background: #fff; color: #172033; box-shadow: 0 8px 28px rgba(15,23,42,.12); }
        .report-a4-inner { box-sizing: border-box; width: 100%; min-height: 100%; padding: 25px 30px; font-size: 10px; line-height: 1.25; }
        .report-a4 table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .report-a4 th, .report-a4 td { border: 1px solid #cbd5e1; padding: 4px 6px; overflow-wrap: anywhere; }
        .report-a4 th { background: #eef2f7; font-weight: 700; text-align: left; }
        .report-a4 .section-title { font-size: 11px; font-weight: 800; color: #243b68; border-bottom: 1px solid #94a3b8; padding-bottom: 3px; margin-bottom: 6px; }
        @media (max-width: 560px) { .report-a4-inner { padding: 12px; font-size: 8px; } .report-a4 th,.report-a4 td { padding: 2px 3px; } }
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body * { visibility: hidden !important; }
          #report-card-pdf-document, #report-card-pdf-document * { visibility: visible !important; }
          #report-card-pdf-document { position: absolute; left: 0; top: 0; width: 210mm; height: 297mm; max-width: none; min-height: 0; aspect-ratio: auto; margin: 0; overflow: hidden; box-shadow: none; }
          #report-card-pdf-document .report-a4-inner { width: 100%; height: 100%; min-height: 0; }
        }
      `}</style>

      <section id="report-card-pdf-document" className="report-a4" aria-label="A4 report card document preview">
        <div data-report-content className="report-a4-inner flex flex-col gap-3">
          <header className="flex items-center gap-3 border-b-[3px] border-[#243b68] pb-3">
            <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
              {settings.logo_path ? <img src={settings.logo_path} alt="School logo" crossOrigin="anonymous" className="h-full w-full object-contain" /> : <span className="text-xl font-black text-[#243b68]">{settings.school_name.split(" ").slice(0,2).map((part) => part[0]).join("")}</span>}
            </div>
            <div className="min-w-0 flex-1 text-center">
              <h2 className="text-[17px] font-extrabold uppercase leading-tight tracking-wide text-[#243b68]">{settings.school_name}</h2>
              <p className="mt-1 text-[9px] italic text-slate-600">“{OFFICIAL_REPORT_MOTTO}”</p>
              <p className="mt-1 text-[9px] text-slate-700">{[settings.location, settings.phone, settings.email, settings.whatsapp ? `WhatsApp: ${settings.whatsapp}` : ""].filter(Boolean).join(" · ")}</p>
            </div>
          </header>

          <div className="text-center">
            <h3 className="inline-block rounded bg-[#243b68] px-5 py-1.5 text-[12px] font-bold uppercase tracking-wider text-white">{assessment === "End of Term" ? "Official end-of-term report" : "Provisional performance report"}</h3><p className="mt-1 text-[10px] font-semibold text-slate-600">{selectedTerm ? selectedTerm.academicYearName + " · " + selectedTerm.name + " · " + assessment : "No academic term selected"}</p>
          </div>

          <section className="flex items-center gap-3 rounded border border-slate-200 p-2">
            <div className="h-[82px] w-[72px] shrink-0 overflow-hidden rounded border border-slate-300 bg-slate-50">
              {learner.photoUrl ? <img src={learner.photoUrl} alt={learner.firstName + " " + learner.lastName} crossOrigin="anonymous" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center px-1 text-center text-[8px] text-slate-400">Learner photo</div>}
            </div>
            <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2">
              <p><span className="text-slate-500">Learner name</span><br/><strong className="text-[12px]">{learner.firstName} {learner.middleName || ""} {learner.lastName}</strong></p>
              <p><span className="text-slate-500">Admission number</span><br/><strong>{learner.admissionNo}</strong></p>
              <p><span className="text-slate-500">Class / Stream</span><br/><strong>{reportClassLevel}{reportStream ? " / " + reportStream : ""}</strong></p>
              <p><span className="text-slate-500">{primaryReport ? "Date of birth" : "Age"}</span><br/><strong>{primaryReport ? (learner.dateOfBirth ? learner.dateOfBirth.toLocaleDateString("en-GB") : "—") : learnerAge}</strong></p>
              {!primaryReport && <p><span className="text-slate-500">Sex</span><br/><strong>{learner.sex || "—"}</strong></p>}
              {!primaryReport && <p><span className="text-slate-500">Overall grade</span><br/><strong>{getGrade(Number(averageScore))}</strong></p>}
            </div>
          </section>

          <section>
            <h4 className="section-title">Academic performance</h4>
            {learner.marks.length === 0 ? <p className="py-2 text-slate-500">No marks have been entered for this learner.</p> : primaryReport ? (
              <table>
                <thead><tr><th style={{width:"24%"}}>Subjects</th><th>Assessment / Exam</th><th style={{width:"10%",textAlign:"center"}}>Score</th><th style={{width:"9%",textAlign:"center"}}>Out of</th><th style={{width:"10%"}}>Grade</th><th style={{width:"20%"}}>Subject Teacher</th></tr></thead>
                <tbody>
                  {learner.marks.map((mark) => <tr key={mark.id}><td className="font-semibold">{mark.subject.name}</td><td>{mark.exam.name}</td><td style={{textAlign:"center"}}>{mark.score}</td><td style={{textAlign:"center"}}>100</td><td className="font-bold">{getGrade(mark.score)}</td><td>{mark.teacher.user?.name || "—"}</td></tr>)}
                  <tr className="font-bold"><td colSpan={2} style={{textAlign:"right"}}>Average score</td><td style={{textAlign:"center"}}>{averageScore}</td><td style={{textAlign:"center"}}>100</td><td>{getGrade(Number(averageScore))}</td><td>—</td></tr>
                </tbody>
              </table>
            ) : (
              <table>
                <thead><tr><th style={{width:"23%"}}>Learning Area</th><th style={{width:"9%",textAlign:"center"}}>Score</th><th style={{width:"9%",textAlign:"center"}}>Out of</th><th style={{width:"25%"}}>Comment</th><th style={{width:"10%"}}>Grade</th><th style={{width:"24%"}}>Teacher</th></tr></thead>
                <tbody>
                  {learner.marks.map((mark) => <tr key={mark.id}><td className="font-semibold">{mark.subject.name}</td><td style={{textAlign:"center"}}>{mark.score}</td><td style={{textAlign:"center"}}>100</td><td>{getGradeComment(mark.score)}</td><td className="font-bold">{getGrade(mark.score)}</td><td>{mark.teacher.user?.name || "—"}</td></tr>)}
                  <tr className="font-bold"><td>Total / Average</td><td style={{textAlign:"center"}}>{totalScore} / {averageScore}</td><td style={{textAlign:"center"}}>{learner.marks.length * 100}</td><td>Overall performance</td><td>{getGrade(Number(averageScore))}</td><td>—</td></tr>
                </tbody>
              </table>
            )}
          </section>

          {!primaryReport && (
            <section>
              <h4 className="section-title">Grading key</h4>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
                {[...gradingScales].sort((a, b) => b.minScore - a.minScore).map((band) => (
                  <p key={band.id} className="text-[8px] leading-relaxed"><strong>{band.grade}</strong> · {band.minScore}–{band.maxScore} · {band.comment || "No description configured"}</p>
                ))}
              </div>
            </section>
          )}

          <section>
            <h4 className="section-title">Attendance summary</h4>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[["School days",totalDays],["Present",presentDays],["Absent",absentDays],["Late",lateDays]].map(([label,value]) => <div key={label} className="rounded border border-slate-200 px-2 py-1.5"><p className="text-[8px] uppercase text-slate-500">{label}</p><p className="text-[14px] font-bold text-[#243b68]">{value}</p></div>)}
            </div>
          </section>

          {primaryReport ? (
            <section className="grid grid-cols-2 gap-4">
              <div><h4 className="section-title">Class teacher’s comment</h4><div className="h-8 border-b border-dashed border-slate-400"></div></div>
              <div><h4 className="section-title">Head teacher’s comment</h4><div className="h-8 border-b border-dashed border-slate-400"></div></div>
            </section>
          ) : (
            <>
              <section className="grid grid-cols-2 gap-4">
                <div><h4 className="section-title">Class teacher’s comment</h4><p className="text-[9px] leading-relaxed">{displayedClassComment}</p></div>
                <div><h4 className="section-title">Head teacher’s comment</h4><p className="text-[9px] leading-relaxed">{displayedHeadComment}</p></div>
              </section>
              <section className="grid grid-cols-2 gap-3 rounded border border-slate-200 p-2">
                <div><p className="text-[8px] uppercase text-slate-500">Promoted to</p><p className="font-bold">{promotedTo}</p></div>
                <div><p className="text-[8px] uppercase text-slate-500">School fees · {selectedTerm?.name || "Selected term"}</p><p className="font-bold">Amount: {feesAmount.toLocaleString()} UGX · Paid: {feesPaid.toLocaleString()} UGX · Balance: {feesBalance.toLocaleString()} UGX</p></div>
                <div><p className="text-[8px] uppercase text-slate-500">Next term begins</p><p className="font-semibold">{nextTerm?.startDate?.toLocaleDateString("en-GB") || "Not configured"}</p></div>
                <div><p className="text-[8px] uppercase text-slate-500">Next term ends</p><p className="font-semibold">{nextTerm?.endDate?.toLocaleDateString("en-GB") || "Not configured"}</p></div>
              </section>
            </>
          )}

          {assessment === "End of Term" && (
            <>
              {qrDataUrl && (
                <section className="flex items-center justify-between gap-3 rounded border border-slate-200 p-2">
                  <div><p className="text-[9px] font-bold text-[#243b68]">Official report verification</p><p className="mt-1 text-[8px] text-slate-600">Scan to confirm the school's official record. This QR does not replace physical signatures or the school stamp.</p></div>
                  <img src={qrDataUrl} alt="Report verification QR code" className="h-[76px] w-[76px] shrink-0" />
                </section>
              )}
              {reportRecord?.verificationStatus === "REVOKED" && <p className="text-[8px] font-bold text-rose-700">Previous verification revoked — this report requires re-issue.</p>}
            </>
          )}
          <footer className="mt-auto grid grid-cols-2 gap-8 pt-3 text-[9px]">
            <div className="border-t border-slate-500 pt-1 text-center">Class teacher’s signature</div>
            <div className="border-t border-slate-500 pt-1 text-center">Head teacher’s signature / school stamp</div>
          </footer>
        </div>
      </section>

      {!primaryReport && assessment === "End of Term" && selectedTerm && (
        <section className="mx-auto mt-5 max-w-[900px] space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 print:hidden">
          <div>
            <h2 className="text-base font-bold text-slate-900">Early-years report review</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Comments are generated from recorded results and the configured grading bands. Authorised staff can review and save them before downloading the report.</p>
          </div>
          {canEditClassComment && (
            <form action={saveEarlyYearsReportCommentAction} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <input type="hidden" name="learnerId" value={learner.id} />
              <input type="hidden" name="academicTermId" value={selectedTerm.id} />
              <input type="hidden" name="commentType" value="classTeacher" />
              <label className="block text-xs font-bold text-slate-700">Class Teacher comment
                <textarea name="comment" defaultValue={displayedClassComment} maxLength={700} rows={3} className="mt-1.5 min-h-24 w-full min-w-0 rounded-lg border border-slate-300 p-3 text-sm font-normal leading-5" />
              </label>
              <button className="min-h-11 w-full rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white sm:w-auto">Save Class Teacher comment</button>
            </form>
          )}
          {canEditHeadComment && (
            <form action={saveEarlyYearsReportCommentAction} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <input type="hidden" name="learnerId" value={learner.id} />
              <input type="hidden" name="academicTermId" value={selectedTerm.id} />
              <input type="hidden" name="commentType" value="headTeacher" />
              <label className="block text-xs font-bold text-slate-700">Head Teacher comment
                <textarea name="comment" defaultValue={displayedHeadComment} maxLength={700} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal leading-5" />
              </label>
              <button className="min-h-10 rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white">Save Head Teacher comment</button>
            </form>
          )}
          {!canEditClassComment && !canEditHeadComment && <p className="text-xs text-slate-500">Report comments are managed by the Class Teacher, Head Teacher and Admin.</p>}
        </section>
      )}

      {assessment === "End of Term" && selectedTerm && canIssueVerification && (
        <section className="mx-auto mt-5 max-w-[900px] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Official QR verification</h2>
              <p className="mt-1 text-xs text-slate-500">{reportRecord?.verificationStatus === "ISSUED" && !reportRecord.revokedAt ? "This report has an active verification QR printed on it." : reportRecord?.verificationStatus === "REVOKED" ? "The previous QR is revoked. Issue a new one after confirming the report." : "Issue a unique QR after all End-of-Term subject marks have been approved."}</p>
            </div>
            {reportRecord?.verificationStatus === "ISSUED" && !reportRecord.revokedAt ? (
              <form action={revokeEarlyYearsReportVerificationAction}>
                <input type="hidden" name="learnerId" value={learner.id} />
                <input type="hidden" name="academicTermId" value={selectedTerm.id} />
                <button className="min-h-10 rounded-lg border border-rose-200 px-4 text-xs font-semibold text-rose-700">Revoke QR</button>
              </form>
            ) : (
              <form action={issueEarlyYearsReportVerificationAction}>
                <input type="hidden" name="learnerId" value={learner.id} />
                <input type="hidden" name="academicTermId" value={selectedTerm.id} />
                <button className="min-h-10 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white">Issue QR</button>
              </form>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
