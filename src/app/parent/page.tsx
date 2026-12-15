import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { ParentMessageForm, ParentComplaintForm } from "@/components/parent/ParentForms";
import LearningMaterials from "@/components/parent/LearningMaterials";
import NotificationBell from "@/components/NotificationBell";

export const dynamic = "force-dynamic";

export default async function ParentDashboard() {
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
              marks: { include: { subject: true, exam: true } },
              gateLogs: { include: { collector: true }, orderBy: { timestamp: "desc" }, take: 3 }
            }
          },
        },
      },
    },
  });

  if (!guardian) return <div className="p-10 text-center text-red-600">Parent profile not found. Please contact the school office.</div>;

  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: user.id }, { receiverId: user.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  const complaints = await prisma.complaint.findMany({
    where: { parentId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const staffCandidates = await prisma.user.findMany({
    where: { role: { in: ["ADMIN", "TEACHER"] }, status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      role: true,
      teacherProfile: {
        select: {
          isHeadTeacher: true,
          classTeacherAssignment: true,
          subjectAssignments: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });
  const childScopes = guardian.learners.map(({ learner }) => ({
    classLevel: learner.classLevel,
    stream: learner.stream,
  }));
  const staff = staffCandidates
    .filter((candidate) => {
      if (candidate.role === "ADMIN") return true;
      const teacher = candidate.teacherProfile;
      if (!teacher) return false;
      if (teacher.isHeadTeacher) return childScopes.length > 0;
      return childScopes.some(({ classLevel, stream }) => {
        const classMatch =
          teacher.classTeacherAssignment?.classLevel === classLevel &&
          (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === stream);
        const subjectMatch = teacher.subjectAssignments.some((assignment) =>
          assignment.classLevel === classLevel &&
          (!assignment.stream || assignment.stream === stream)
        );
        return classMatch || subjectMatch;
      });
    })
    .map(({ id, name, role }) => ({ id, name, role }));

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <div className="mb-8 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
          <p className="text-sm text-gray-600">Parent Portal</p>
          <Link href="/parent/change-password" className="mt-2 inline-flex min-h-9 items-center rounded-md border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5">Change Password</Link>
        </div>
        <div className="flex shrink-0 items-center gap-2"><Link href="/messages" className="inline-flex min-h-10 items-center rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 sm:px-4 sm:text-sm">School messages</Link><NotificationBell /></div>
      </div>

      <div className="space-y-8">
        {guardian.learners.length === 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            No learner has been linked to this parent account yet. Please contact the school office.
          </div>
        )}
        {guardian.learners.map((link) => {
          const learner = link.learner;
          return (
            <div key={learner.id} className="overflow-hidden rounded-lg border border-primary/20 bg-white shadow-sm">
              <div className="flex flex-col gap-3 bg-primary px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">{learner.firstName} {learner.lastName}</h2>
                  <p className="text-xs text-white/80">Adm No: {learner.admissionNo} | Class: {learner.classLevel}{learner.stream ? ` ${learner.stream}` : ""}</p>
                </div>
                <Link href={`/reports/${learner.id}`} className="inline-flex min-h-10 items-center justify-center rounded bg-accent px-3 py-2 text-sm font-bold text-primary-dark transition hover:bg-accent-light">
                  View Report Card
                </Link>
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
          );
        })}

        <div className="mt-8 grid gap-6 border-t pt-8 md:grid-cols-2">
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 border-b pb-2 text-lg font-semibold text-gray-800">Send a Message</h2>
            <ParentMessageForm staff={staff} />
            <h3 className="mb-2 mt-6 text-sm font-semibold">My Messages</h3>
            <div className="space-y-2">
              {messages.map(m => (
                <div key={m.id} className={`rounded p-2 text-xs ${m.senderId === user.id ? "bg-blue-50" : "bg-gray-50"}`}>
                  <p className="mb-1 text-[10px] text-gray-500">{m.senderId === user.id ? `To: ${m.receiver.name}` : `From: ${m.sender.name}`} | {m.createdAt.toLocaleDateString()}</p>
                  <p>{m.content}</p>
                </div>
              ))}
              {messages.length === 0 && <p className="text-xs text-gray-500">No messages yet.</p>}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 border-b pb-2 text-lg font-semibold text-gray-800">Lodge a Complaint</h2>
            <ParentComplaintForm />
            <h3 className="mb-2 mt-6 text-sm font-semibold">My Complaints</h3>
            <div className="space-y-2">
              {complaints.map(c => (
                <div key={c.id} className="rounded border bg-gray-50 p-2 text-xs">
                  <div className="mb-1 flex justify-between font-bold">
                    <span>{c.ticketNo}</span>
                    <span className={c.status === "OPEN" ? "text-yellow-600" : "text-green-600"}>{c.status}</span>
                  </div>
                  <p className="mb-1 font-semibold">{c.subject}</p>
                  <p className="text-gray-600">{c.description}</p>
                </div>
              ))}
              {complaints.length === 0 && <p className="text-xs text-gray-500">No complaints submitted.</p>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
