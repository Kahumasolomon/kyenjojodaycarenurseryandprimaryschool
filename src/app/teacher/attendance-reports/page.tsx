import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import AttendancePdfDownloadButton from "./AttendancePdfDownloadButton";
import { getPublicSettings } from "@/lib/settings";
import LiveSearchInput from "@/components/shared/LiveSearchInput";

export const dynamic = "force-dynamic";

type SearchParams = {
  date?: string;
  report?: string;
  classLevel?: string;
  subjectId?: string;
  stream?: string;
  q?: string;
};

function validDate(value?: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toISOString().slice(0, 10);
}

function dayRange(value: string) {
  const start = new Date(`${value}T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { gte: start, lt: end };
}

function displayDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString("en-UG", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

function Totals({ rows }: { rows: { status: string }[] }) {
  const present = rows.filter((row) => row.status === "PRESENT").length;
  const late = rows.filter((row) => row.status === "LATE").length;
  const absent = rows.filter((row) => row.status === "ABSENT").length;
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-700">Present</p><p className="text-xl font-bold text-emerald-900">{present}</p></div>
      <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-700">Late</p><p className="text-xl font-bold text-amber-900">{late}</p></div>
      <div className="rounded-xl bg-rose-50 p-3"><p className="text-xs text-rose-700">Absent</p><p className="text-xl font-bold text-rose-900">{absent}</p></div>
    </div>
  );
}

export default async function AttendanceReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "TEACHER" && user.role !== "ADMIN")) redirect("/login");

  const isAdmin = user.role === "ADMIN";
  const teacher = isAdmin ? null : await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true, subjectAssignments: { include: { subject: true } } },
  });
  if (!isAdmin && !teacher) redirect("/login");
  const isHeadTeacher = Boolean(teacher?.isHeadTeacher);

  const date = validDate(searchParams.date);
  const report = searchParams.report === "lesson" ? "lesson" : "class";
  const selectedClass = searchParams.classLevel || "";
  const selectedSubject = searchParams.subjectId || "";
  const selectedStream = searchParams.stream || "";
  const learnerQuery = (searchParams.q || "").trim();
  const learnerSearchFilter = learnerQuery ? { OR: [
    { firstName: { contains: learnerQuery, mode: "insensitive" as const } },
    { lastName: { contains: learnerQuery, mode: "insensitive" as const } },
    { admissionNo: { contains: learnerQuery, mode: "insensitive" as const } },
  ] } : {};
  const dateRange = dayRange(date);
  const academicTermForDate = await prisma.academicTerm.findFirst({
    where: { startDate: { lte: new Date(`${date}T12:00:00.000Z`) }, endDate: { gte: new Date(`${date}T12:00:00.000Z`) } },
    include: { academicYear: { select: { name: true } } },
  });

  const permittedClasses = Array.from(new Set([
    teacher?.classTeacherAssignment?.classLevel,
    ...(teacher?.subjectAssignments.map((item) => item.classLevel) || []),
  ].filter((item): item is string => Boolean(item))));
  const activeLearners = await prisma.learnerProfile.findMany({
    where: {
      status: "ACTIVE",
      ...((isAdmin || isHeadTeacher)
        ? {}
        : { classLevel: { in: permittedClasses.length ? permittedClasses : ["__no_assigned_class__"] } }),
    },
    select: { id: true, classLevel: true, stream: true },
  });
  const classOptions = Array.from(new Set(activeLearners.map((item) => item.classLevel))).sort();
  const classLevel = classOptions.includes(selectedClass) ? selectedClass : (classOptions[0] || "");
  const streamOptions = Array.from(new Set(activeLearners.filter((item) => item.classLevel === classLevel).map((item) => item.stream || ""))).sort();
  const stream = streamOptions.includes(selectedStream) ? selectedStream : (teacher?.classTeacherAssignment?.classLevel === classLevel ? (teacher.classTeacherAssignment.stream || "") : "");

  const assignments = (isAdmin || isHeadTeacher)
    ? await prisma.classSubject.findMany({
        include: { subject: { select: { id: true, name: true } } },
        orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
      }).then((items) => items.map((item) => ({
        subjectId: item.subjectId, subjectName: item.subject.name, classLevel: item.classLevel, stream: "",
      })))
    : (teacher?.subjectAssignments || []).map((item) => ({
        subjectId: item.subjectId, subjectName: item.subject.name, classLevel: item.classLevel, stream: item.stream || "",
      }));

  const availableSubjects = assignments.filter((item) => item.classLevel === classLevel);
  const subjectId = availableSubjects.some((item) => item.subjectId === selectedSubject)
    ? selectedSubject
    : (availableSubjects[0]?.subjectId || "");
  const selectedAssignment = availableSubjects.find((item) => item.subjectId === subjectId);
  const reportStream = report === "lesson" && selectedAssignment?.stream ? selectedAssignment.stream : stream;

  const canViewClassRegister = isAdmin || isHeadTeacher || (
    teacher?.classTeacherAssignment?.classLevel === classLevel &&
    (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === stream)
  );
  const classRecords = report === "class" && classLevel && canViewClassRegister
    ? await prisma.attendance.findMany({
        where: {
          date: dateRange,
          learner: {
            status: "ACTIVE",
            classLevel,
            ...(stream ? { stream } : {}),
            ...learnerSearchFilter,
          },
        },
        include: { learner: { select: { admissionNo: true, firstName: true, lastName: true, stream: true } } },
        orderBy: [{ learner: { firstName: "asc" } }, { learner: { lastName: "asc" } }],
      })
    : [];

  const lessonSessions = report === "lesson" && classLevel && subjectId
    ? await prisma.subjectAttendanceSession.findMany({
        where: {
          date: dateRange,
          classLevel,
          subjectId,
          ...(reportStream ? { stream: reportStream } : {}),
          ...((isAdmin || isHeadTeacher) ? {} : { teacherId: teacher!.id }),
        },
        include: {
          subject: { select: { name: true } },
          teacher: { include: { user: { select: { name: true } } } },
          records: {
            where: learnerQuery ? { learner: learnerSearchFilter } : undefined,
            include: { learner: { select: { admissionNo: true, firstName: true, lastName: true } } },
            orderBy: { learner: { firstName: "asc" } },
          },
        },
        orderBy: { createdAt: "asc" },
      })
    : [];

  const settings = await getPublicSettings();
  const className = classLevel || "No class selected";
  const streamLabel = (report === "lesson" ? reportStream : stream) ? ` · ${report === "lesson" ? reportStream : stream}` : "";
  const title = report === "class" ? "Daily Class Attendance Register" : "Daily Lesson Attendance Record";
  const portalRoot = isAdmin ? "/admin" : "/teacher";

  return (
    <div className="w-full min-w-0 space-y-5">
      <style>{`
        .attendance-report { width: 210mm; min-height: 297mm; max-width: 100%; box-sizing: border-box; margin: 0 auto; padding: 14mm; background: #fff; color: #111827; }
        .attendance-report table { width: 100%; border-collapse: collapse; }
        .attendance-report th, .attendance-report td { border: 1px solid #9ca3af; padding: 6px 8px; font-size: 10pt; }
        .attendance-report thead { display: table-header-group; }
        .attendance-report tr { break-inside: avoid; page-break-inside: avoid; }
        @media (max-width: 640px) { .attendance-report { padding: 8mm 5mm; } }
      `}</style>

      <div className="report-controls flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href={portalRoot} className="text-sm font-semibold text-indigo-700 hover:underline">← {isAdmin ? "Admin dashboard" : "Teacher dashboard"}</Link>
          <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-slate-900">Attendance reports</h1>
          <p className="mt-1 text-sm text-slate-600">Preview the A4 report, then download it directly as a PDF.</p>
          <p className="mt-1 text-xs font-medium text-indigo-700">Academic period for selected date: {academicTermForDate ? `${academicTermForDate.academicYear.name} · ${academicTermForDate.name}` : "No configured term covers this date"}</p>
        </div>
        <AttendancePdfDownloadButton filename={`attendance-${report}-${classLevel || "school"}-${date}.pdf`} />
      </div>

      <form method="GET" className="report-controls grid min-w-0 gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 sm:p-4 lg:grid-cols-5">
        <input type="hidden" name="q" value={searchParams.q || ""} />
        <label className="text-sm font-semibold text-slate-700">Report type
          <select name="report" defaultValue={report} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal">
            <option value="class">Class attendance</option>
            <option value="lesson">Lesson attendance</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Date
          <input type="date" name="date" defaultValue={date} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 font-normal" />
        </label>
        <label className="text-sm font-semibold text-slate-700">Class
          <select name="classLevel" defaultValue={classLevel} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal">
            {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Stream
          <select name="stream" defaultValue={stream} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal">
            <option value="">All streams</option>
            {streamOptions.filter(Boolean).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Subject (lesson report)
          <select name="subjectId" defaultValue={subjectId} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal">
            {availableSubjects.map((item) => <option key={item.subjectId} value={item.subjectId}>{item.subjectName}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2 lg:col-span-5">
          <button type="submit" className="min-h-11 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 sm:w-auto">View report</button>
        </div>
      </form>

      <div className="report-controls rounded-xl border border-slate-200 bg-white p-3">
        <LiveSearchInput placeholder="Search learner name or admission number in this report" ariaLabel="Search attendance report learners" className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        <p className="mt-1 text-xs text-slate-500">{report === "class" ? classRecords.length : lessonSessions.reduce((count, session) => count + session.records.length, 0)} learner record(s) shown</p>
      </div>
      <div className="text-center text-xs font-semibold text-slate-500 report-controls">A4 document preview · Download creates a clean PDF without portal navigation</div>
      <section id="attendance-pdf-document" className="attendance-report space-y-5 border border-slate-200 shadow-sm">
        <div className="border-b border-slate-200 pb-4 text-center">
          <img src={settings.logo_path || "/logo.png"} alt="School logo" className="mx-auto mb-2 h-20 w-20 object-contain" crossOrigin="anonymous" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">{settings.school_name}</p>
          {settings.motto && <p className="mt-1 text-xs italic text-slate-600">“{settings.motto}”</p>}
          <p className="mt-1 text-xs text-slate-500">{[settings.location, settings.phone, settings.email].filter(Boolean).join(" · ")}</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{displayDate(date)}</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">{className}{streamLabel}</p>
          <p className="mt-1 text-xs text-slate-500">Prepared by: {user.name} · {isAdmin ? "Administrator" : "Teacher"}</p>
        </div>

        {report === "class" ? (
          !canViewClassRegister ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Class-register reports are available to the assigned class teacher or Head Teacher. Use the lesson report for your subject attendance.</p>
          ) : (
          <>
            <Totals rows={classRecords} />
            {classRecords.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No class attendance has been saved for this class and date. Save the register first, then return to print it.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase text-slate-600"><tr><th className="px-3 py-3">No.</th><th className="px-3 py-3">Admission No.</th><th className="px-3 py-3">Learner name</th><th className="px-3 py-3">Stream</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Signature</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {classRecords.map((item, index) => <tr key={item.id}><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5">{item.learner.admissionNo}</td><td className="px-3 py-2.5 font-medium">{item.learner.firstName} {item.learner.lastName}</td><td className="px-3 py-2.5">{item.learner.stream || "—"}</td><td className="px-3 py-2.5 font-semibold">{item.status}</td><td className="px-3 py-2.5"> </td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
          </>
          )
        ) : (
          lessonSessions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No lesson attendance has been saved for this subject, class and date. Record lesson attendance first, then return to print it.</p>
          ) : (
            lessonSessions.map((session) => (
              <div key={session.id} className="space-y-3">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-2">
                  <div><h3 className="font-bold text-slate-900">{session.subject.name}</h3><p className="text-xs text-slate-500">Teacher: {session.teacher.user?.name || "Teacher"}</p></div>
                  <p className="text-xs font-semibold text-slate-600">{session.records.length} learners</p>
                </div>
                <Totals rows={session.records} />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead className="bg-slate-100 text-xs uppercase text-slate-600"><tr><th className="px-3 py-3">No.</th><th className="px-3 py-3">Admission No.</th><th className="px-3 py-3">Learner name</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Signature</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {session.records.map((item, index) => <tr key={item.id}><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5">{item.learner.admissionNo}</td><td className="px-3 py-2.5 font-medium">{item.learner.firstName} {item.learner.lastName}</td><td className="px-3 py-2.5 font-semibold">{item.status}</td><td className="px-3 py-2.5"> </td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )
        )}

        <div className="grid gap-8 border-t border-slate-200 pt-6 text-sm sm:grid-cols-2">
          <div><p className="mb-8 text-slate-600">Teacher's signature: __________________________</p><p className="text-slate-600">Date: __________________</p></div>
          <div><p className="mb-8 text-slate-600">Head Teacher's signature: _____________________</p><p className="text-slate-600">Date: __________________</p></div>
        </div>
        <p className="text-center text-[10px] text-slate-400">Official school attendance record · Kyenjojo Daycare Nursery and Primary School</p>
      </section>
    </div>
  );
}
