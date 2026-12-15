import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { teacherReplyAction, teacherSendMessageAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherMessagesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true, subjectAssignments: true },
  });
  if (!teacher) redirect("/login");

  const messages = await prisma.message.findMany({
    where: { OR: [{ receiverId: user.id }, { senderId: user.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  const parentCandidates = await prisma.user.findMany({
    where: { role: "PARENT", status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      guardianProfile: {
        select: {
          learners: { select: { learner: { select: { classLevel: true, stream: true } } } },
        },
      },
    },
    orderBy: { name: "asc" },
  });
  const parents = parentCandidates.filter((parent) => {
    const learners = parent.guardianProfile?.learners ?? [];
    if (teacher.isHeadTeacher) return learners.length > 0;
    return learners.some(({ learner }) => {
      const classMatch =
        teacher.classTeacherAssignment?.classLevel === learner.classLevel &&
        (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === learner.stream);
      const subjectMatch = teacher.subjectAssignments.some((assignment) =>
        assignment.classLevel === learner.classLevel &&
        (!assignment.stream || assignment.stream === learner.stream)
      );
      return classMatch || subjectMatch;
    });
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-6 sm:py-7">
      <div className="flex flex-wrap gap-2">
        <a href="/teacher" className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200">Attendance</a>
        <a href="/teacher/marks" className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200">Enter Grades</a>
        <a href="/teacher/homework" className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200">Homework</a>
        <a href="/teacher/messages" className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">Inbox & Messages</a>
      </div>

      <div className="grid gap-5 md:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.6fr)]">
        <section className="h-fit rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h1 className="border-b pb-3 text-lg font-bold text-gray-900">Message a parent</h1>
          <p className="mt-2 text-xs leading-5 text-gray-500">Only parents of learners in your assigned class or subject groups are listed.</p>
          {parents.length === 0 ? (
            <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-500">No linked parent accounts are available for your current assignments.</p>
          ) : (
            <form action={teacherSendMessageAction} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-gray-700" htmlFor="teacher-message-recipient">Recipient</label>
              <select id="teacher-message-recipient" name="receiverId" required className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                <option value="">Select parent...</option>
                {parents.map((parent) => <option key={parent.id} value={parent.id}>{parent.name}</option>)}
              </select>
              <textarea name="content" placeholder="Write your message..." required maxLength={4000} rows={4} className="w-full rounded-lg border border-gray-300 p-3 text-sm" />
              <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Send message</button>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between border-b pb-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900">My messages</h2>
              <p className="mt-1 text-xs text-gray-500">Your direct conversations with parents and school administration.</p>
            </div>
            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">{messages.length}</span>
          </div>
          {messages.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No messages yet.</p> : (
            <div className="space-y-3">
              {messages.map((message) => (
                <article key={message.id} className={`rounded-xl border p-3 text-sm ${message.senderId === user.id ? "border-indigo-100 bg-indigo-50/60" : "border-gray-100 bg-gray-50"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                    <p><span className="font-semibold text-gray-800">{message.sender.name}</span> to <span className="font-semibold text-gray-800">{message.receiver.name}</span></p>
                    <time dateTime={message.createdAt.toISOString()}>{message.createdAt.toLocaleString()}</time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-gray-800">{message.content}</p>
                  {message.receiverId === user.id && (
                    <form action={teacherReplyAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input type="hidden" name="receiverId" value={message.senderId} />
                      <input name="content" placeholder="Write a reply..." required maxLength={4000} className="min-h-10 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm" />
                      <button type="submit" className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white">Reply</button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
