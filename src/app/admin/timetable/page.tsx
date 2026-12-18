import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import TimetableForm from "@/components/admin/TimetableForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { createSlotAction, updateSlotAction, deleteSlotAction } from "./actions";

export const dynamic = "force-dynamic";

const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
function displayTime(value: string) {
  const match = /^(\\d{2}):(\\d{2})$/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]);
  const minute = match[2];
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
}

export default async function AdminTimetablePage() {
  await requireAdmin();
  const [slots, classTeacherRows, subjectTeacherRows, classSubjectRows] = await Promise.all([
    prisma.timetable.findMany({ orderBy: [{ classLevel: "asc" }, { startTime: "asc" }] }),
    prisma.classTeacherAssignment.findMany({ include: { teacher: { include: { user: { select: { name: true, status: true } } } } } }),
    prisma.teacherSubjectAssignment.findMany({ include: { teacher: { include: { user: { select: { name: true, status: true } } } }, subject: { select: { name: true } } } }),
    prisma.classSubject.findMany({ include: { subject: { select: { name: true } } }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] }),
  ]);

  const subjectOptions: Record<string, string[]> = {};
  const teacherOptions: Record<string, { classTeacher: string[]; subjects: Record<string, string[]> }> = {};
  for (const row of classTeacherRows) {
    const name = row.teacher.user?.name;
    if (name && row.teacher.user?.status === "ACTIVE") {
      teacherOptions[row.classLevel] ??= { classTeacher: [], subjects: {} };
      teacherOptions[row.classLevel].classTeacher.push(name);
    }
  }
  for (const row of subjectTeacherRows) {
    const name = row.teacher.user?.name;
    if (name && row.teacher.user?.status === "ACTIVE") {
      teacherOptions[row.classLevel] ??= { classTeacher: [], subjects: {} };
      teacherOptions[row.classLevel].subjects[row.subject.name] ??= [];
      teacherOptions[row.classLevel].subjects[row.subject.name].push(name);
    }
  }
  for (const row of classSubjectRows) {
    if (!subjectOptions[row.classLevel]) subjectOptions[row.classLevel] = [];
    subjectOptions[row.classLevel].push(row.subject.name);
  }

  const grouped: Record<string, typeof slots> = {};
  for (const slot of slots) {
    if (!grouped[slot.classLevel]) grouped[slot.classLevel] = [];
    grouped[slot.classLevel].push(slot);
  }
  for (const lessons of Object.values(grouped)) {
    lessons.sort((a, b) => dayOrder.indexOf(a.dayOfWeek) - dayOrder.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime));
  }
  const assignedCount = slots.filter(slot => slot.teacher).length;
  const classCount = Object.keys(grouped).length;

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 pb-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Academic planning</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Class timetables</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">Plan lessons by class, assign the responsible teacher and keep parent and teacher schedules clear.</p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">School week · Monday–Friday</span>
        </div>
      </header>

      <section aria-label="Timetable overview" className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Lessons", value: slots.length },
          { label: "Classes", value: classCount },
          { label: "Teachers assigned", value: `${assignedCount}/${slots.length}` },
        ].map(item => (
          <div key={item.label} className="min-w-0 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-5 sm:py-4">
            <p className="text-[11px] font-medium leading-tight text-slate-500 sm:text-sm">{item.label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-4">
          <TimetableForm action={createSlotAction} subjectOptions={subjectOptions} teacherOptions={teacherOptions} />
          <div className="mt-3 rounded-xl bg-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-600">
            <strong className="text-slate-800">Scheduling tip:</strong> assign a teacher account rather than typing a name. This links the lesson to that teacher’s teaching overview.
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Published lesson slots</h2>
              <p className="text-xs text-slate-500">Grouped by class and ordered by weekday and start time.</p>
            </div>
            <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">{slots.length} total</span>
          </div>

          {Object.entries(grouped).map(([classLevel, lessons]) => (
            <section key={classLevel} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
                <h3 className="font-bold text-slate-900">{classLevel}</h3>
                <span className="text-xs font-medium text-slate-500">{lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}</span>
              </div>
              <div className="divide-y divide-slate-100">
                {lessons.map(slot => (
                  <article key={slot.id} className="min-w-0 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{slot.dayOfWeek}</span>
                          <span className="text-xs font-medium tabular-nums text-slate-500">{displayTime(slot.startTime)} – {displayTime(slot.endTime)}</span>
                        </div>
                        <h4 className="mt-2 font-semibold text-slate-900">{slot.subject}</h4>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                          <span aria-hidden="true">👤</span>
                          {slot.teacher || "Teacher not assigned"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <details className="group">
                          <summary className="min-h-9 cursor-pointer list-none rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</summary>
                          <div className="mt-3 sm:absolute sm:right-8 sm:z-10 sm:w-[min(440px,calc(100vw-2rem))]">
                            <TimetableForm action={updateSlotAction} subjectOptions={subjectOptions} teacherOptions={teacherOptions} initial={slot} compact />
                          </div>
                        </details>
                        <ConfirmSubmitButton
                          action={deleteSlotAction}
                          fields={{ id: slot.id }}
                          title="Delete this lesson?"
                          message={`This permanently removes ${slot.subject} from ${classLevel} on ${slot.dayOfWeek} (${displayTime(slot.startTime)}–${displayTime(slot.endTime)}). Teachers and parents will no longer see this timetable slot. This cannot be undone.`}
                          confirmLabel="Delete lesson"
                          buttonLabel="Delete"
                          buttonClassName="min-h-9 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}

          {slots.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-700" aria-hidden="true">▦</div>
              <h3 className="mt-3 font-semibold text-slate-900">No lessons added yet</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Start by adding a class, weekday, lesson time, subject and responsible teacher using the form.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
