import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import PrintReportCardsButton from "@/components/teacher/PrintReportCardsButton";
import { shareClassReportLinksWithParentsAction } from "@/app/reports/actions";
import { getPublicSettings } from "@/lib/settings";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";
import { getGradingClassGroup, isPrimaryClass } from "@/lib/ple-grading";
import QRCode from "qrcode";

export const dynamic = "force-dynamic";

const examTypes = ["Beginning of Term", "Mid-Term", "End of Term"];

function formatLearnerAge(dateOfBirth: Date | null, referenceDate: Date): string {
  if (!dateOfBirth || dateOfBirth > referenceDate) return "—";
  let years = referenceDate.getFullYear() - dateOfBirth.getFullYear();
  let months = referenceDate.getMonth() - dateOfBirth.getMonth();
  if (referenceDate.getDate() < dateOfBirth.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  return years > 0 ? years + " years " + months + " months" : months + " months";
}

export default async function TeacherReportCardsPage({
  searchParams,
}: {
  searchParams: { academicTermId?: string; term?: string; year?: string; examName?: string; classLevel?: string; shared?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  if (!teacher) redirect("/login");

  const availableClasses = teacher.isHeadTeacher
    ? await prisma.classSubject.findMany({ distinct: ["classLevel"], select: { classLevel: true }, orderBy: { classLevel: "asc" } })
    : [];
  const selectedClass = teacher.isHeadTeacher
    ? (availableClasses.some((item) => item.classLevel === searchParams.classLevel) ? searchParams.classLevel : availableClasses[0]?.classLevel)
    : teacher.classTeacherAssignment?.classLevel;
  if (!selectedClass) {
    return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-bold">Class report cards</h1><p className="mt-2 text-sm text-slate-600">A class-teacher assignment is required to prepare report cards.</p></main>;
  }

  const terms = await prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true, isCurrent: true, startDate: true } } }, orderBy: [{ academicYear: { name: "desc" } }, { termNumber: "asc" }] });
  const currentTerm = await getCurrentAcademicTerm();
  const selectedTerm = terms.find((item) => item.id === searchParams.academicTermId)
    || terms.find((item) => item.id === currentTerm?.id)
    || terms[0];
  const term = selectedTerm?.name || (searchParams.term && searchParams.term.startsWith("Term ") ? searchParams.term : "Term 1");
  const year = selectedTerm?.academicYear.startDate?.getUTCFullYear() ?? (Number(selectedTerm?.academicYear.name.split("/")[0]) || Number(searchParams.year) || new Date().getFullYear());
  const examName = examTypes.includes(searchParams.examName || "") ? searchParams.examName! : "End of Term";
  const settings = await getPublicSettings();
  const primaryReport = isPrimaryClass(selectedClass);
  const gradingScales = await prisma.gradingScale.findMany({ where: { classGroup: getGradingClassGroup(selectedClass) }, orderBy: { maxScore: "desc" } });
  const getGrade = (score: number) => gradingScales.find((band) => score >= band.minScore && score <= band.maxScore)?.grade || "—";

  const streamFilter = !teacher.isHeadTeacher && teacher.classTeacherAssignment?.stream
    ? { stream: teacher.classTeacherAssignment.stream }
    : {};
  const learnerSelect = {
    id: true,
    firstName: true,
    middleName: true,
    lastName: true,
    admissionNo: true,
    stream: true,
    dateOfBirth: true,
    sex: true,
    photoUrl: true,
    attendances: {
      where: selectedTerm?.startDate && selectedTerm?.endDate
        ? { date: { gte: selectedTerm.startDate, lte: selectedTerm.endDate } }
        : { id: "__no_selected_attendance__" },
      select: { status: true },
    },
    invoices: {
      where: selectedTerm
        ? { academicYearId: selectedTerm.academicYearId, term: selectedTerm.name }
        : { id: "__no_selected_invoice__" },
      include: { payments: { select: { amount: true } } },
    },
    progressions: selectedTerm
      ? { where: { OR: [{ sourceAcademicYearId: selectedTerm.academicYearId }, { targetAcademicYearId: selectedTerm.academicYearId }] }, select: { sourceAcademicYearId: true, targetAcademicYearId: true, finalClassLevel: true, status: true } }
      : { where: { id: "__no_selected_progression__" }, select: { sourceAcademicYearId: true, targetAcademicYearId: true, finalClassLevel: true, status: true } },
    reportCardRecords: selectedTerm
      ? { where: { academicTermId: selectedTerm.id }, select: { classTeacherComment: true, headTeacherComment: true, verificationToken: true, verificationStatus: true, revokedAt: true, issuedAt: true } }
      : { where: { id: "__no_selected_report__" }, select: { classTeacherComment: true, headTeacherComment: true, verificationToken: true, verificationStatus: true, revokedAt: true, issuedAt: true } },
  } as const;
  const learners = selectedTerm?.academicYear.isCurrent
    ? await prisma.learnerProfile.findMany({
        where: { classLevel: selectedClass, status: "ACTIVE", ...streamFilter },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        select: learnerSelect,
      })
    : (await prisma.enrollment.findMany({
        where: {
          academicYearId: selectedTerm?.academicYearId || "__no_selected_year__",
          classLevel: selectedClass,
          ...streamFilter,
        },
        include: { learner: { select: learnerSelect } },
        orderBy: [{ learner: { firstName: "asc" } }, { learner: { lastName: "asc" } }],
      })).map((enrollment) => enrollment.learner);
  const currentClassSubjects = await prisma.classSubject.findMany({
    where: { classLevel: selectedClass },
    include: { subject: { select: { id: true, name: true } } },
    orderBy: { subject: { name: "asc" } },
  });
  const marks = learners.length ? await prisma.mark.findMany({
    where: {
      approvalStatus: "APPROVED",
      learnerId: { in: learners.map((learner) => learner.id) },
      exam: { name: examName, academicTermId: selectedTerm?.id, classLevel: selectedClass },
    },
    select: { learnerId: true, subjectId: true, score: true, teacher: { select: { user: { select: { name: true } } } } },
  }) : [];
  const markedSubjects = marks.length
    ? await prisma.subject.findMany({ where: { id: { in: [...new Set(marks.map((mark) => mark.subjectId))] } }, select: { id: true, name: true } })
    : [];
  const currentSubjectIds = new Set(currentClassSubjects.map((item) => item.subjectId));
  const classSubjects = [
    ...currentClassSubjects.map((item) => ({ subjectId: item.subjectId, subject: item.subject })),
    ...markedSubjects.filter((item) => !currentSubjectIds.has(item.id)).map((item) => ({ subjectId: item.id, subject: item })),
  ].sort((a, b) => a.subject.name.localeCompare(b.subject.name));
  const scoreMap = new Map(marks.map((mark) => [mark.learnerId + ":" + mark.subjectId, mark]));
  const qrEntries = await Promise.all(learners.map(async (learner) => {
    const record = learner.reportCardRecords[0];
    if (!record?.verificationToken || record.verificationStatus !== "ISSUED" || record.revokedAt) return [learner.id, null] as const;
    const url = new URL("/reports/verify/" + record.verificationToken, process.env.NEXT_PUBLIC_SITE_URL || "https://www.kyenjojodaycarenurseryandprimaryschool.online").toString();
    const dataUrl = await QRCode.toDataURL(url, { width: 160, margin: 1, errorCorrectionLevel: "M" }).catch(() => null);
    return [learner.id, dataUrl] as const;
  }));
  const qrByLearner = new Map(qrEntries);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-3 py-5 sm:px-6 sm:py-8">
      <style>{`@media print { .print-hide { display: none !important; } .report-card { break-after: page; box-shadow: none !important; border: 1px solid #94a3b8 !important; } body { background: white !important; } }`}</style>
      <header className="print-hide flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Class teacher workspace</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Class report cards</h1>
          <p className="mt-1 text-sm text-slate-500">Only approved subject marks are included in official report cards.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintReportCardsButton disabled={learners.length === 0} filename={`${selectedClass}-${term}-${year}-${examName.replaceAll(" ", "-")}-reports.pdf`} />
          <form action={shareClassReportLinksWithParentsAction}>
            <input type="hidden" name="classLevel" value={selectedClass} />
            <input type="hidden" name="academicTermId" value={selectedTerm?.id || ""} />
            <input type="hidden" name="assessment" value={examName} />
            <button type="submit" disabled={learners.length === 0} className="min-h-11 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Send report links to parents</button>
          </form>
        </div>
      </header>

      <form method="GET" className="print-hide grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">\n        {teacher.isHeadTeacher && <label className="text-xs font-semibold text-slate-700">Class<select name="classLevel" defaultValue={selectedClass} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">{availableClasses.map((item) => <option key={item.classLevel} value={item.classLevel}>{item.classLevel}</option>)}</select></label>}
        <label className="text-xs font-semibold text-slate-700">Academic year & term
          <select name="academicTermId" defaultValue={selectedTerm?.id || ""} required className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
            {terms.map((item) => <option key={item.id} value={item.id}>{item.academicYear.name} · {item.name}{item.status === "ACTIVE" ? " · Active" : item.status === "COMPLETED" ? " · Completed" : ""}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">Assessment
          <select name="examName" defaultValue={examName} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
            {examTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
        <div className="sm:col-span-3"><button className="min-h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white">Load report cards</button></div>
      </form>

      {searchParams.shared !== undefined && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">Report links sent to {searchParams.shared} parent account(s). Parents can open them from Messages after signing in.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-slate-900">{selectedClass} · {examName} · {term} {year}</h2>
        <p className="text-xs text-slate-500">{learners.length} learners · {classSubjects.length} subjects · {marks.length} approved marks</p>
      </div>

      {learners.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No active learners are currently assigned to this class.</div>
      ) : classSubjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No subjects are allocated to this class yet.</div>
      ) : (
        <div id="class-report-cards-document" className="grid gap-4">
          {learners.map((learner) => {
            const scores = classSubjects.map((item) => scoreMap.get(learner.id + ":" + item.subjectId));
            const entered = scores.filter((mark) => !!mark);
            const total = entered.reduce((sum, mark) => sum + (mark?.score || 0), 0);
            const average = entered.length ? total / entered.length : null;
            return (
              const record = learner.reportCardRecords[0];
              const averageBand = average === null ? null : gradingScales.find((band) => average >= band.minScore && average <= band.maxScore);
              const gradeComment = (score: number) => gradingScales.find((band) => score >= band.minScore && score <= band.maxScore)?.comment?.trim() || "No grade comment configured.";
              const classComment = record?.classTeacherComment || (average === null
                ? "No approved subject results have been recorded for this assessment."
                : averageBand?.comment
                  ? "Recorded average: " + average.toFixed(1) + "% (" + averageBand.grade + "). " + averageBand.comment
                  : "Recorded average: " + average.toFixed(1) + "% (grade " + (averageBand?.grade || "not configured") + ").");
              const headComment = record?.headTeacherComment || (average === null
                ? "Overall performance will be reviewed after subject results are recorded."
                : "Overall recorded performance for " + examName.toLowerCase() + ": " + average.toFixed(1) + "% — grade " + (averageBand?.grade || "not configured") + ".");
              const attendanceTotal = learner.attendances.length;
              const attendancePresent = learner.attendances.filter((item) => item.status === "PRESENT").length;
              const attendanceAbsent = learner.attendances.filter((item) => item.status === "ABSENT").length;
              const attendanceLate = learner.attendances.filter((item) => item.status === "LATE").length;
              const feesAmount = learner.invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
              const feesPaid = learner.invoices.reduce((sum, invoice) => sum + invoice.payments.reduce((paid, payment) => paid + payment.amount, 0), 0);
              const progression = learner.progressions.find((item) => item.targetAcademicYearId === selectedTerm?.academicYearId && item.status === "APPROVED")
                || learner.progressions.find((item) => item.sourceAcademicYearId === selectedTerm?.academicYearId && item.status === "APPROVED");
              const promotedTo = progression?.finalClassLevel || "Not yet approved";
              const learnerAge = formatLearnerAge(learner.dateOfBirth, selectedTerm?.endDate || new Date());
              const nextTerm = selectedTerm?.endDate
                ? terms.filter((item) => item.startDate && item.startDate > selectedTerm.endDate!).sort((a, b) => a.startDate!.getTime() - b.startDate!.getTime())[0] || null
                : null;
              const qrDataUrl = qrByLearner.get(learner.id);
              return (
                <article key={learner.id} className="report-card flex min-h-[980px] flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div className="border-b-[3px] border-[#243b68] pb-3 text-center">
                    <img src={settings.logo_path || "/logo.png"} alt="School logo" className="mx-auto mb-2 h-16 w-16 object-contain" crossOrigin="anonymous" />
                    <h2 className="text-lg font-extrabold uppercase tracking-wide text-[#243b68]">{settings.school_name}</h2>
                    {settings.motto && <p className="mt-1 text-xs italic text-slate-600">“{settings.motto}”</p>}
                    <p className="mt-1 text-[10px] text-slate-500">{[settings.location, settings.phone, settings.email].filter(Boolean).join(" · ")}</p>
                    <p className="mt-2 inline-block rounded bg-[#243b68] px-4 py-1.5 text-xs font-bold uppercase text-white">{examName === "End of Term" ? "Official End-of-Term Report" : "Provisional Performance Report"}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-600">{selectedTerm?.academicYear.name || year} · {term} · {examName}</p>
                  </div>

                  {primaryReport ? (
                    <div className="my-2 grid grid-cols-2 gap-2 text-sm">
                      <p><span className="text-slate-500">Learner:</span> <strong>{learner.firstName} {learner.middleName || ""} {learner.lastName}</strong></p>
                      <p><span className="text-slate-500">Admission No:</span> <strong>{learner.admissionNo}</strong></p>
                      <p><span className="text-slate-500">Class:</span> <strong>{selectedClass}{learner.stream ? " · " + learner.stream : ""}</strong></p>
                    </div>
                  ) : (
                    <section className="flex items-center gap-3 rounded border border-slate-200 p-2">
                      <div className="h-20 w-[70px] shrink-0 overflow-hidden rounded border border-slate-300 bg-slate-50">
                        {learner.photoUrl ? <img src={learner.photoUrl} alt={learner.firstName + " " + learner.lastName} crossOrigin="anonymous" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center px-1 text-center text-[8px] text-slate-400">Learner photo</div>}
                      </div>
                      <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <p><span className="text-slate-500">Learner name</span><br/><strong>{learner.firstName} {learner.middleName || ""} {learner.lastName}</strong></p>
                        <p><span className="text-slate-500">Admission number</span><br/><strong>{learner.admissionNo}</strong></p>
                        <p><span className="text-slate-500">Class / stream</span><br/><strong>{selectedClass}{learner.stream ? " / " + learner.stream : ""}</strong></p>
                        <p><span className="text-slate-500">Age</span><br/><strong>{learnerAge}</strong></p>
                        <p><span className="text-slate-500">Sex</span><br/><strong>{learner.sex || "—"}</strong></p>
                        <p><span className="text-slate-500">Overall grade</span><br/><strong>{average === null ? "—" : getGrade(average)}</strong></p>
                      </div>
                    </section>
                  )}

                  <div className="print-hide flex justify-end">
                    <Link href={\`/reports/\${learner.id}?termId=\${selectedTerm?.id || ""}&assessment=\${encodeURIComponent(examName)}\`} className="inline-flex min-h-9 items-center rounded-lg border border-indigo-200 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Open full report and comments</Link>
                  </div>

                  <section>
                    <h3 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase text-[#243b68]">Academic performance</h3>
                    <div className="overflow-x-auto">
                      {primaryReport ? (
                        <table className="w-full min-w-[420px] border-collapse text-xs">
                          <thead><tr className="bg-slate-100 text-left"><th className="border border-slate-300 px-2 py-2">Subjects</th><th className="border border-slate-300 px-2 py-2 text-center">Score</th><th className="border border-slate-300 px-2 py-2 text-center">Out of</th><th className="border border-slate-300 px-2 py-2">Grade</th><th className="border border-slate-300 px-2 py-2">Teacher</th></tr></thead>
                          <tbody>{classSubjects.map((item) => {
                            const mark = scoreMap.get(learner.id + ":" + item.subjectId);
                            return <tr key={item.subjectId}><td className="border border-slate-300 px-2 py-2">{item.subject.name}</td><td className="border border-slate-300 px-2 py-2 text-center font-semibold">{mark ? mark.score : "—"}</td><td className="border border-slate-300 px-2 py-2 text-center">100</td><td className="border border-slate-300 px-2 py-2 font-semibold">{mark ? getGrade(mark.score) : "—"}</td><td className="border border-slate-300 px-2 py-2">{mark?.teacher.user?.name || "—"}</td></tr>;
                          })}</tbody>
                          <tfoot><tr className="bg-slate-50 font-bold"><td className="border border-slate-300 px-2 py-2">Total / Average</td><td className="border border-slate-300 px-2 py-2 text-center">{total} / {average === null ? "—" : average.toFixed(1)}</td><td className="border border-slate-300 px-2 py-2 text-center">100</td><td className="border border-slate-300 px-2 py-2">{average === null ? "—" : getGrade(average)}</td><td className="border border-slate-300 px-2 py-2">{entered.length} of {classSubjects.length} subjects entered</td></tr></tfoot>
                        </table>
                      ) : (
                        <table className="w-full min-w-[540px] border-collapse text-[10px]">
                          <thead><tr className="bg-slate-100 text-left"><th className="border border-slate-300 px-2 py-2">Learning Area</th><th className="border border-slate-300 px-2 py-2 text-center">Score</th><th className="border border-slate-300 px-2 py-2 text-center">Out of</th><th className="border border-slate-300 px-2 py-2">Comment</th><th className="border border-slate-300 px-2 py-2">Grade</th><th className="border border-slate-300 px-2 py-2">Teacher</th></tr></thead>
                          <tbody>{classSubjects.map((item) => {
                            const mark = scoreMap.get(learner.id + ":" + item.subjectId);
                            return <tr key={item.subjectId}><td className="border border-slate-300 px-2 py-2 font-semibold">{item.subject.name}</td><td className="border border-slate-300 px-2 py-2 text-center">{mark ? mark.score : "—"}</td><td className="border border-slate-300 px-2 py-2 text-center">100</td><td className="border border-slate-300 px-2 py-2">{mark ? gradeComment(mark.score) : "No result recorded"}</td><td className="border border-slate-300 px-2 py-2 font-bold">{mark ? getGrade(mark.score) : "—"}</td><td className="border border-slate-300 px-2 py-2">{mark?.teacher.user?.name || "—"}</td></tr>;
                          })}</tbody>
                          <tfoot><tr className="bg-slate-50 font-bold"><td className="border border-slate-300 px-2 py-2">Total / Average</td><td className="border border-slate-300 px-2 py-2 text-center">{total} / {average === null ? "—" : average.toFixed(1)}</td><td className="border border-slate-300 px-2 py-2 text-center">{entered.length * 100}</td><td className="border border-slate-300 px-2 py-2">Overall performance</td><td className="border border-slate-300 px-2 py-2">{average === null ? "—" : getGrade(average)}</td><td className="border border-slate-300 px-2 py-2">—</td></tr></tfoot>
                        </table>
                      )}
                    </div>
                  </section>

                  {!primaryReport && (
                    <>
                      <section>
                        <h3 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase text-[#243b68]">Grading key</h3>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
                          {[...gradingScales].sort((a, b) => b.minScore - a.minScore).map((band) => <p key={band.id} className="text-[8px]"><strong>{band.grade}</strong> · {band.minScore}–{band.maxScore} · {band.comment || "No description configured"}</p>)}
                        </div>
                      </section>
                      <section>
                        <h3 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase text-[#243b68]">Attendance summary</h3>
                        <div className="grid grid-cols-4 gap-2 text-center">
                          {[["School days", attendanceTotal], ["Present", attendancePresent], ["Absent", attendanceAbsent], ["Late", attendanceLate]].map(([label, value]) => <div key={label} className="rounded border border-slate-200 px-2 py-1"><p className="text-[8px] uppercase text-slate-500">{label}</p><p className="text-sm font-bold text-[#243b68]">{value}</p></div>)}
                        </div>
                      </section>
                      <section className="grid grid-cols-2 gap-3">
                        <div><h3 className="mb-1 border-b border-slate-300 pb-1 text-[10px] font-extrabold uppercase text-[#243b68]">Class Teacher comment</h3><p className="text-[9px] leading-relaxed">{classComment}</p></div>
                        <div><h3 className="mb-1 border-b border-slate-300 pb-1 text-[10px] font-extrabold uppercase text-[#243b68]">Head Teacher comment</h3><p className="text-[9px] leading-relaxed">{headComment}</p></div>
                      </section>
                      <section className="grid grid-cols-2 gap-3 rounded border border-slate-200 p-2 text-[9px]">
                        <div><p className="uppercase text-slate-500">Promoted to</p><p className="font-bold">{promotedTo}</p></div>
                        <div><p className="uppercase text-slate-500">School fees · {term}</p><p className="font-bold">Amount: {feesAmount.toLocaleString()} UGX · Paid: {feesPaid.toLocaleString()} UGX · Balance: {(feesAmount - feesPaid).toLocaleString()} UGX</p></div>
                        <div><p className="uppercase text-slate-500">Next term begins</p><p className="font-semibold">{nextTerm?.startDate?.toLocaleDateString("en-GB") || "Not configured"}</p></div>
                        <div><p className="uppercase text-slate-500">Next term ends</p><p className="font-semibold">{nextTerm?.endDate?.toLocaleDateString("en-GB") || "Not configured"}</p></div>
                      </section>
                      {qrDataUrl && <section className="flex items-center justify-between gap-3 rounded border border-slate-200 p-2"><div><p className="text-[9px] font-bold text-[#243b68]">Official report verification</p><p className="mt-1 text-[8px] text-slate-600">Scan to verify the school record. This QR does not replace physical signatures or the school stamp.</p></div><img src={qrDataUrl} alt="Report verification QR code" className="h-16 w-16 shrink-0" /></section>}
                      {record?.verificationStatus === "REVOKED" && <p className="text-[8px] font-bold text-rose-700">Previous report verification was revoked.</p>}
                    </>
                  )}

                  <footer className="mt-auto grid grid-cols-2 gap-8 pt-3 text-[9px]">
                    <div className="border-t border-slate-500 pt-1 text-center">Class Teacher’s signature</div>
                    <div className="border-t border-slate-500 pt-1 text-center">Head Teacher’s signature / school stamp</div>
                  </footer>
                </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
