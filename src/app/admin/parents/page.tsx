import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { ParentMessageForm, ParentComplaintForm } from "@/components/parent/ParentForms";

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
              gateLogs: { 
                include: { collector: true }, // <-- ADDED: So we can show who collected the child
                orderBy: { timestamp: "desc" }, 
                take: 5 
              }
            }
          },
        },
      },
    },
  });

  if (!guardian) return <div className="p-10 text-center text-red-600">Profile not found.</div>;

  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: user.id }, { receiverId: user.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  const complaints = await prisma.complaint.findMany({
    where: { parentId: user.id },
    orderBy: { createdAt: "desc" },
  });

  // Smart filtering: Only Admins and the specific teacher for their child's class
  const childClassLevels = guardian.learners.map(l => l.learner.classLevel);

  const staff = await prisma.user.findMany({
    where: {
      OR: [
        { role: "ADMIN" },
        {
          role: "TEACHER",
          teacherProfile: {
            assignedClass: { in: childClassLevels }
          }
        }
      ]
    },
    select: { id: true, name: true, role: true } 
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
          <p className="text-sm text-gray-600">Parent Portal</p>
        </div>
        <form action="/api/logout" method="post">
           <button type="submit" className="rounded bg-gray-200 px-3 py-1 text-sm text-gray-800 hover:bg-gray-300">Sign out</button>
        </form>
      </div>

      <div className="space-y-8">
        {/* CHILDREN PROFILES */}
        {guardian.learners.map((link) => {
          const learner = link.learner;
          return (
            <div key={learner.id} className="rounded-lg border border-primary/20 bg-white shadow-sm overflow-hidden">
              <div className="bg-primary text-white px-4 py-3 flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-semibold">{learner.firstName} {learner.lastName}</h2>
                  <p className="text-xs text-white/80">Adm No: {learner.admissionNo} | Class: {learner.classLevel} {learner.stream}</p>
                </div>
                <Link href={`/reports/${learner.id}`} className="bg-accent text-primary-dark font-bold px-3 py-1.5 rounded text-sm hover:bg-accent-light transition">
                  View Report Card
                </Link>
              </div>
              <div className="p-4 grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Fees</h3>
                    {learner.invoices.length === 0 ? <p className="text-sm text-gray-500">No invoices.</p> : (
                      <div className="space-y-2">
                        {learner.invoices.map(inv => {
                          const totalPaid = inv.payments.reduce((sum, p) => sum + p.amount, 0);
                          const balance = inv.amount - totalPaid;
                          return (
                            <div key={inv.id} className="flex justify-between bg-gray-50 p-2 rounded text-sm">
                              <span>{inv.term}</span>
                              <span className={balance <= 0 ? "text-green-600 font-bold" : "text-red-600 font-bold"}>
                                {balance <= 0 ? "Paid" : `${balance.toLocaleString()} UGX`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* GATE ACTIVITY (SAFE COLLECTION VIEW) */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Gate Activity</h3>
                    {learner.gateLogs.length === 0 ? <p className="text-sm text-gray-500">No gate activity yet.</p> : (
                      <div className="space-y-2">
                        {learner.gateLogs.map(log => (
                          <div key={log.id} className="flex flex-col bg-gray-50 p-2 rounded text-sm">
                            <div className="flex justify-between">
                              <span className={log.type === "ARRIVAL" ? "text-green-700 font-semibold" : "text-red-700 font-semibold"}>
                                {log.type}
                              </span>
                              <span className="text-gray-600">{log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            {log.type === "DEPARTURE" && log.collector && (
                              <div className="text-[10px] text-gray-500 mt-1 border-t pt-1">
                                Collected by: <span className="font-semibold text-gray-700">{log.collector.name}</span> 
                                {log.vehiclePlate && ` (${log.vehiclePlate})`}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* COMMUNICATION & COMPLAINTS */}
        <div className="grid gap-6 md:grid-cols-2 mt-8 border-t pt-8">
          
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Send a Message</h2>
            <ParentMessageForm staff={staff} />

            <h3 className="font-semibold text-sm mt-6 mb-2">My Messages</h3>
            <div className="space-y-2">
              {messages.map(m => (
                <div key={m.id} className={`p-2 rounded text-xs ${m.senderId === user.id ? 'bg-blue-50' : 'bg-gray-50'}`}>
                  <p className="text-[10px] text-gray-500 mb-1">
                    {m.senderId === user.id ? `To: ${m.receiver.name}` : `From: ${m.sender.name}`} | {m.createdAt.toLocaleDateString()}
                  </p>
                  <p>{m.content}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Lodge a Complaint</h2>
            <ParentComplaintForm />

            <h3 className="font-semibold text-sm mt-6 mb-2">My Complaints</h3>
            <div className="space-y-2">
              {complaints.map(c => (
                <div key={c.id} className="bg-gray-50 p-2 rounded text-xs border">
                  <div className="flex justify-between font-bold mb-1">
                    <span>{c.ticketNo}</span>
                    <span className={c.status === "OPEN" ? "text-yellow-600" : "text-green-600"}>{c.status}</span>
                  </div>
                  <p className="font-semibold mb-1">{c.subject}</p>
                  <p className="text-gray-600">{c.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}