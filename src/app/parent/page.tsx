import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import LearningMaterials from "@/components/parent/LearningMaterials";
import NotificationBell from "@/components/NotificationBell";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";
import { school } from "@/lib/content";
import { linkAdditionalLearnerAction } from "./actions";

export const dynamic = "force-dynamic";

function displayLessonTime(value: string) {
  const match = /^(\\d{2}):(\\d{2})$/.exec(value);
  if (!match) return "Time needs updating";
  const hour = Number(match[1]);
  return String(hour % 12 || 12) + ":" + match[2] + " " + (hour >= 12 ? "PM" : "AM");
}

export default async function ParentDashboard({ searchParams }: { searchParams?: { childLinked?: string; childLinkError?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  const guardian = await prisma.guardianProfile.findUnique({
    where: { userId: user.id },
    include: {
      learners: {
        include: {
          learner: {
            include: {
              invoices: { include: { payments: true } },
              marks: { include: { subject: true, exam: true }, orderBy: { exam: { year: "desc" } } },
              gateLogs: { include: { collector: true }, orderBy: { timestamp: "desc" }, take: 3 },
              attendances: { orderBy: { date: "desc" } }
            }
          },
        },
      },
    },
  });

  if (!guardian) return <div className="p-10 text-center text-red-600">Parent profile not found. Please contact the school office.</div>;
  const currentAcademicYear = await prisma.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true, name: true } });
  const activeTerm = currentAcademicYear ? await getCurrentAcademicTerm(currentAcademicYear.id) : null;
  const classLevels = [...new Set(guardian.learners.map((item) => item.learner.classLevel))];
  const [homework, timetable] = await Promise.all([
    prisma.homework.findMany({
      where: { classLevel: { in: classLevels } },
      include: { teacher: { include: { user: { select: { name: true } } } } },
      orderBy: { dueDate: "asc" },
      take: 30,
    }),
    prisma.timetable.findMany({
      where: { classLevel: { in: classLevels } },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    }),
  ]);

  const linkedLearnerIds = guardian.learners.map((item) => item.learner.id);
  const siblingSuggestions = guardian.phone ? await prisma.learnerProfile.findMany({
    where: {
      id: { notIn: linkedLearnerIds },
      status: "ACTIVE",
      OR: [
        { fatherPhone: guardian.phone, fatherName: { equals: user.name, mode: "insensitive" } },
        { motherPhone: guardian.phone, motherName: { equals: user.name, mode: "insensitive" } },
      ],
    },
    select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true, dateOfBirth: true },
    take: 10,
    orderBy: { firstName: "asc" },
  }) : [];




  return (
    <main className="mx-auto max-w-5xl px-3 py-5 sm:px-5 sm:py-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:mb-7">
        <div className="min-w-0">
          <h1 className="break-words font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
          <p className="text-sm text-gray-600">Parent Portal</p>
          <p className="mt-1 text-xs font-medium text-indigo-700">{school.motto}</p>
          <div className="mt-2 flex flex-wrap gap-2"><Link href="/account/profile" className="inline-flex min-h-9 items-center rounded-md border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5">My Profile</Link><Link href="/parent/change-password" className="inline-flex min-h-9 items-center rounded-md border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5">Change Password</Link></div>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end"><Link href="/parent/progressions" className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-700 sm:flex-none sm:px-4 sm:text-sm">Progression</Link><Link href="/messages" className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 sm:flex-none sm:px-4 sm:text-sm">Messages</Link><NotificationBell /></div>
      </div>

      <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950"><span className="font-semibold">Current academic period:</span> {currentAcademicYear ? currentAcademicYear.name + (activeTerm ? " · " + activeTerm.name : " · No active term set") : "No current academic year set"}</div>
      {searchParams?.childLinked && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">The learner has been linked to your parent account.</p>}
      {searchParams?.childLinkError && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">We could not link that learner. Check the admission number and date of birth, and make sure your name and registered phone number match the school record. Contact the school office if the details need correction.</p>}
      <section className="mb-6 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Add another child</h2>
          <p className="mt-1 text-sm text-slate-600">Possible sibling matches are suggestions only. Review each learner and choose to link them. You can also add a child manually using the school admission number and date of birth.</p>
        </div>
        {siblingSuggestions.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {siblingSuggestions.map((learner) => (
              <form key={learner.id} action={linkAdditionalLearnerAction} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0 text-sm">
                  <p className="break-words font-semibold text-slate-900">{learner.firstName} {learner.lastName}</p>
                  <p className="text-xs text-slate-600">{learner.admissionNo} · {learner.classLevel}{learner.stream ? " " + learner.stream : ""}</p>
                </div>
                <input type="hidden" name="admissionNo" value={learner.admissionNo} />
                <input type="hidden" name="dateOfBirth" value={learner.dateOfBirth ? learner.dateOfBirth.toISOString().slice(0, 10) : ""} />
                <button type="submit" className="min-h-9 shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white">Confirm link</button>
              </form>
            ))}
          </div>
        )}
        <form action={linkAdditionalLearnerAction} className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-sm font-medium text-slate-700">School admission number
            <input name="admissionNo" required placeholder="e.g. KDC012" className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium text-slate-700">Learner date of birth
            <input name="dateOfBirth" type="date" required className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <button type="submit" className="min-h-10 rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/5">Verify and add child</button>
        </form>
      </section>
      <div className="space-y-5">
        {guardian.learners.length === 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            No learner has been linked to this parent account yet. Please contact the school office.
          </div>
        )}
        {guardian.learners.map((link) => {
          const learner = link.learner;
          return (
            <div key={learner.id} id={`learner-${learner.id}`} className="overflow-hidden rounded-lg border border-primary/20 bg-white shadow-sm">
              <div className="flex flex-col gap-3 bg-primary px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {learner.photoUrl ? (
                    <img
                      src={learner.photoUrl}
                      alt={`${learner.firstName} ${learner.lastName}`}
                      className="h-14 w-14 shrink-0 rounded-lg border border-white/30 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-[10px] text-white/80">No photo</div>
                  )}
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold">{learner.firstName} {learner.lastName}</h2>
                    <p className="break-words text-xs leading-5 text-white/80">Adm No: {learner.admissionNo} | Class: {learner.classLevel}{learner.stream ? ` ${learner.stream}` : ""}</p>
                  </div>
                </div>
                <Link href={`/reports/${learner.id}`} className="inline-flex min-h-10 w-full items-center justify-center rounded bg-accent px-3 py-2 text-sm font-bold text-primary-dark transition hover:bg-accent-light sm:w-auto">
                  View Report Card
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4 sm:px-4">
                {[
                  ["Present", learner.attendances.filter((item) => item.status === "PRESENT").length],
                  ["Absent", learner.attendances.filter((item) => item.status === "ABSENT").length],
                  ["Late", learner.attendances.filter((item) => item.status === "LATE").length],
                  ["Attendance records", learner.attendances.length],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="break-words text-[11px] font-medium text-slate-500">{label}</p>
                    <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">{value}</p>
                  </div>
                ))}
              </div>

              <details className="mx-3 mb-3 rounded-xl border border-slate-200 bg-white sm:mx-4">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                  <span>More learner details</span><span className="hidden text-xs font-medium text-slate-500 sm:inline">Attendance · grades · fees · timetable</span>
                  <span aria-hidden="true" className="text-slate-400">⌄</span>
                </summary>
                <div className="space-y-4 border-t border-slate-100 py-4">
              <section className="mx-3 rounded-xl border border-slate-200 p-4 sm:mx-4">
                <h3 className="mb-3 text-sm font-bold text-slate-900">Recent attendance</h3>
                {learner.attendances.length ? (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {learner.attendances.slice(0, 6).map((attendance) => (
                      <div key={attendance.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <span className="text-slate-600">{attendance.date.toLocaleDateString("en-GB")}</span>
                        <span className={"rounded-full px-2 py-1 text-[10px] font-bold " + (attendance.status === "PRESENT" ? "bg-emerald-100 text-emerald-800" : attendance.status === "ABSENT" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800")}>{attendance.status}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-xs text-slate-500">No attendance has been recorded yet.</p>}
              </section>
              <div className="grid gap-4 px-3 sm:px-4 md:grid-cols-2">
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">Learner information</h3>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div><dt className="text-slate-500">Boarding</dt><dd className="mt-1 font-semibold">{learner.boardingStatus}</dd></div>
                    <div><dt className="text-slate-500">Bus route</dt><dd className="mt-1 font-semibold">{learner.busRoute || "Not assigned"}</dd></div>
                    <div><dt className="text-slate-500">Date of birth</dt><dd className="mt-1 font-semibold">{learner.dateOfBirth ? learner.dateOfBirth.toLocaleDateString("en-GB") : "Not recorded"}</dd></div>
                    <div><dt className="text-slate-500">Learner status</dt><dd className="mt-1 font-semibold">{learner.status}</dd></div>
                  </dl>
                </section>
                <section className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">Recent grades</h3>
                    <Link href={"/reports/" + learner.id} className="text-xs font-semibold text-indigo-700 hover:underline">Full report</Link>
                  </div>
                  {learner.marks.length ? (
                    <div className="space-y-2">{learner.marks.slice(0, 5).map((mark) => (
                      <div key={mark.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <span className="min-w-0"><span className="block truncate font-semibold">{mark.subject.name}</span><span className="text-slate-500">{mark.exam.name}</span></span>
                        <span className="shrink-0 font-bold">{mark.score}%</span>
                      </div>
                    ))}</div>
                  ) : <p className="text-xs text-slate-500">No grades have been published yet.</p>}
                </section>
              </div>
              <div className="grid gap-4 px-3 sm:px-4 md:grid-cols-2">
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">Homework and assignments</h3>
                  {homework.filter((item) => item.classLevel === learner.classLevel).length ? (
                    <div className="space-y-2">{homework.filter((item) => item.classLevel === learner.classLevel).slice(0, 6).map((item) => (
                      <article key={item.id} className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{item.subject} · Due {item.dueDate.toLocaleDateString("en-GB")}</p>
                        {item.teacher.user?.name && <p className="mt-1 text-[10px] text-slate-400">Teacher: {item.teacher.user.name}</p>}
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.description}</p>
                      </article>
                    ))}</div>
                  ) : <p className="text-xs text-slate-500">No homework has been posted for this class.</p>}
                </section>
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">Class timetable</h3>
                  {timetable.filter((item) => item.classLevel === learner.classLevel).length ? (
                    <div className="space-y-2">{timetable.filter((item) => item.classLevel === learner.classLevel).map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <span className="block font-semibold text-slate-800">{item.dayOfWeek} · {item.subject}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">Teacher: {item.teacher || "To be assigned"}</span>
                        </div>
                        <span className="shrink-0 text-right text-slate-500">{displayLessonTime(item.startTime)}–{displayLessonTime(item.endTime)}</span>
                      </div>
                    ))}</div>
                  ) : <p className="text-xs text-slate-500">The class timetable has not been published yet.</p>}
                </section>
              </div>
              <div className="grid gap-6 p-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-3 border-b pb-2 font-semibold text-gray-800">Fees</h3>
                  {learner.invoices.length === 0 ? <p className="text-sm text-gray-500">No invoices.</p> : (
                    <div className="space-y-2">
                      {learner.invoices.map(inv => {
                        const totalPaid = inv.payments.reduce((sum, p) => sum + p.amount, 0);
                        const balance = inv.amount - totalPaid;
                        return (
                          <div key={inv.id} className="flex justify-between rounded bg-gray-50 p-2 text-sm">
                            <span>{inv.term}</span>
                            <span className={balance <= 0 ? "font-bold text-green-600" : "font-bold text-red-600"}>
                              {balance <= 0 ? "Paid" : `${balance.toLocaleString()} UGX`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="mb-3 border-b pb-2 font-semibold text-gray-800">Gate Activity</h3>
                    {learner.gateLogs.length === 0 ? <p className="text-sm text-gray-500">No gate activity yet.</p> : (
                      <div className="space-y-2">
                        {learner.gateLogs.map(log => (
                          <div key={log.id} className="flex flex-col rounded bg-gray-50 p-2 text-sm">
                            <div className="flex justify-between">
                              <span className={log.type === "ARRIVAL" ? "font-semibold text-green-700" : "font-semibold text-red-700"}>{log.type}</span>
                              <span className="text-gray-600">{log.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                            </div>
                            {log.type === "DEPARTURE" && log.collector && (
                              <div className="mt-1 border-t pt-1 text-[10px] text-gray-500">
                                Collected by: <span className="font-semibold text-gray-700">{log.collector.name}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <LearningMaterials classLevel={learner.classLevel} />
                </div>
              </div>
                </div>
              </details>
            </div>
          );
        })}


      </div>
    </main>
  );
}
