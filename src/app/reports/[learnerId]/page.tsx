import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function ReportCardPage({ params }: { params: { learnerId: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const learner = await prisma.learnerProfile.findUnique({
    where: { id: params.learnerId },
    include: {
      marks: { include: { subject: true, exam: true } },
      attendances: true,
    },
  });

  if (!learner) notFound();

  let canPrintReport = false;
  if (user.role === "TEACHER") {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { userId: user.id },
      include: { classTeacherAssignment: true },
    });
    const assignment = teacher?.classTeacherAssignment;
    const isAssignedClassTeacher = !!assignment &&
      assignment.classLevel === learner.classLevel &&
      (!assignment.stream || assignment.stream === learner.stream);
    if (!isAssignedClassTeacher) notFound();
    canPrintReport = true;
  } else if (user.role !== "ADMIN" && user.role !== "PARENT") {
    notFound();
  }

  if (user.role === "PARENT") {
    const guardian = await prisma.guardianProfile.findUnique({
      where: { userId: user.id },
      include: { learners: true },
    });
    const isLinked = guardian?.learners.some((l) => l.learnerId === learner.id);
    if (!isLinked) return <div className="p-10 text-center text-red-600 font-bold">Access Denied. You are not authorized to view this learner&apos;s report.</div>;
  }

  const settings = await getPublicSettings();
  const gradingScales = await prisma.gradingScale.findMany({ orderBy: { maxScore: "desc" } });

  const totalDays = learner.attendances.length;
  const presentDays = learner.attendances.filter((a) => a.status === "PRESENT").length;
  const absentDays = learner.attendances.filter((a) => a.status === "ABSENT").length;
  const lateDays = learner.attendances.filter((a) => a.status === "LATE").length;

  const totalScore = learner.marks.reduce((sum, mark) => sum + mark.score, 0);
  const averageScore = learner.marks.length > 0 ? (totalScore / learner.marks.length).toFixed(1) : "0.0";

  const getGrade = (score: number) => {
    const band = gradingScales.find(g => score >= g.minScore && score <= g.maxScore);
    if (band) return `${band.grade} ${band.comment ? `(${band.comment})` : ""}`;
    
    // Fallback if admin hasn't set up grading scales yet
    if (score >= 90) return "A (Distinction)";
    if (score >= 80) return "B (Very Good)";
    if (score >= 70) return "C (Good)";
    if (score >= 60) return "D (Fair)";
    if (score >= 50) return "E (Pass)";
    return "F (Fail)";
  };

  return (
    <main className="min-h-screen bg-gray-100 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-4xl px-4 mb-4 flex justify-between items-center print:hidden">
        <h1 className="text-xl font-bold text-primary">Learner Report Card</h1>
        <div className="flex gap-2">
          <a href={user.role === "TEACHER" ? "/teacher/learners" : user.role === "PARENT" ? "/parent" : "/reports"} className="rounded bg-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-400">
            {user.role === "TEACHER" ? "Back to Class Register" : user.role === "PARENT" ? "Parent Portal" : "Back to Report Cards"}
          </a>
          {canPrintReport && <PrintButton />}
        </div>
      </div>

      <div className="mx-auto max-w-4xl bg-white p-10 shadow-lg print:shadow-none print:p-0 print:max-w-none">
        <div className="border-b-4 border-primary pb-4 mb-6 flex items-center justify-between text-center">
          <div className="w-24">
            {settings.logo_path ? (
              <img src={settings.logo_path} alt="Logo" className="h-20 w-20 object-contain mx-auto" />
            ) : (
              <div className="h-20 w-20 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl mx-auto print:border print:border-black">
                LC
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-serif font-bold text-primary uppercase">{settings.school_name}</h1>
            <p className="text-sm text-gray-600 mt-1">{settings.location} | {settings.phone}</p>
            <p className="text-sm font-semibold text-accent-dark italic mt-1">&quot;{settings.motto}&quot;</p>
          </div>
          <div className="w-24"></div>
        </div>

        <div className="text-center mb-6">
          <h2 className="text-xl font-bold bg-primary/10 text-primary py-2 rounded print:border print:border-black print:bg-transparent print:text-black">
            TERMLY REPORT CARD
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
          <div className="space-y-1">
            <p><span className="font-semibold text-gray-600">Learner Name:</span> <span className="font-bold text-lg">{learner.firstName} {learner.lastName}</span></p>
            <p><span className="font-semibold text-gray-600">Admission No:</span> {learner.admissionNo}</p>
          </div>
          <div className="space-y-1 text-right">
            <p><span className="font-semibold text-gray-600">Class:</span> {learner.classLevel} {learner.stream}</p>
            <p><span className="font-semibold text-gray-600">Date of Birth:</span> {learner.dateOfBirth ? learner.dateOfBirth.toLocaleDateString() : "N/A"}</p>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="font-bold text-primary border-b border-gray-300 pb-1 mb-3">Academic Performance</h3>
          {learner.marks.length === 0 ? (
            <p className="text-sm text-gray-500 italic">No grades have been entered for this learner yet.</p>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-100 print:bg-gray-200">
                  <th className="border border-gray-300 px-3 py-2 text-left">Subject</th>
                  <th className="border border-gray-300 px-3 py-2 text-left">Exam</th>
                  <th className="border border-gray-300 px-3 py-2 text-center w-24">Score</th>
                  <th className="border border-gray-300 px-3 py-2 text-left w-32">Grade</th>
                </tr>
              </thead>
              <tbody>
                {learner.marks.map((mark) => (
                  <tr key={mark.id}>
                    <td className="border border-gray-300 px-3 py-2 font-medium">{mark.subject.name}</td>
                    <td className="border border-gray-300 px-3 py-2 text-gray-600">{mark.exam.name}</td>
                    <td className="border border-gray-300 px-3 py-2 text-center font-bold">{mark.score}</td>
                    <td className="border border-gray-300 px-3 py-2 text-primary font-semibold">{getGrade(mark.score)}</td>
                  </tr>
                ))}
                <tr className="bg-gray-50 print:bg-transparent font-bold">
                  <td colSpan={2} className="border border-gray-300 px-3 py-2 text-right">Average Score / Total:</td>
                  <td className="border border-gray-300 px-3 py-2 text-center text-lg">{averageScore}%</td>
                  <td className="border border-gray-300 px-3 py-2">{getGrade(Number(averageScore))}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        <div className="mb-8">
          <h3 className="font-bold text-primary border-b border-gray-300 pb-1 mb-3">Attendance Record</h3>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div className="border border-gray-300 p-2 rounded print:border-black">
              <p className="text-xs text-gray-500 uppercase">Total Days</p>
              <p className="font-bold text-xl">{totalDays}</p>
            </div>
            <div className="border border-gray-300 p-2 rounded print:border-black">
              <p className="text-xs text-green-600 uppercase font-semibold">Present</p>
              <p className="font-bold text-xl text-green-700">{presentDays}</p>
            </div>
            <div className="border border-gray-300 p-2 rounded print:border-black">
              <p className="text-xs text-red-600 uppercase font-semibold">Absent</p>
              <p className="font-bold text-xl text-red-700">{absentDays}</p>
            </div>
            <div className="border border-gray-300 p-2 rounded print:border-black">
              <p className="text-xs text-yellow-600 uppercase font-semibold">Late</p>
              <p className="font-bold text-xl text-yellow-700">{lateDays}</p>
            </div>
          </div>
        </div>

        <div className="mt-12 space-y-8 text-sm">
          <div>
            <p className="font-semibold text-gray-600 mb-2">Class Teacher&apos;s Comment:</p>
            <div className="border-b border-gray-400 pb-2 h-10 w-full border-dashed"></div>
          </div>
          <div>
            <p className="font-semibold text-gray-600 mb-2">Head Teacher&apos;s Comment:</p>
            <div className="border-b border-gray-400 pb-2 h-10 w-full border-dashed"></div>
          </div>
          
          <div className="flex justify-between items-end pt-8">
            <div className="text-center">
              <div className="w-48 border-t border-gray-500 mb-1"></div>
              <p className="font-semibold text-gray-700">Class Teacher&apos;s Signature</p>
            </div>
            <div className="text-center">
              <div className="w-48 border-t border-gray-500 mb-1"></div>
              <p className="font-semibold text-gray-700">Head Teacher&apos;s Signature / Stamp</p>
            </div>
          </div>
        </div>

        <div className="text-center text-[10px] text-gray-400 mt-12 print:mt-8">
          Generated by {settings.school_name} Management System on {new Date().toLocaleDateString()}
        </div>
      </div>
    </main>
  );
}