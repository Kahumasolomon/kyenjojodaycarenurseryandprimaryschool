import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { sendMessageAction, submitComplaintAction } from "./actions";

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
              gateLogs: { orderBy: { timestamp: "desc" }, take: 3 }
            }
          },
        },
      },
    },
  });

  if (!guardian) return <div className="p-10 text-center text-red-600">Profile not found.</div>;

  // Fetch messages and complaints
  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: user.id }, { receiverId: user.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  const complaints = await prisma.complaint.findMany({
    where: { parentId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });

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
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Gate Activity (Today)</h3>
                    {learner.gateLogs.length === 0 ? <p className="text-sm text-gray-500">No gate activity yet.</p> : (
                      <div className="space-y-2">
                        {learner.gateLogs.map(log => (
                          <div key={log.id} className="flex justify-between bg-gray-50 p-2 rounded text-sm">
                            <span className={log.type === "ARRIVAL" ? "text-green-700 font-semibold" : "text-red-700 font-semibold"}>{log.type}</span>
                            <span className="text-gray-600">{log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
            <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Send a Message to Admin</h2>
            <form action={sendMessageAction} className="space-y-3 mb-6">
              <select name="receiverId" required className="w-full rounded border p-2 text-sm">
                <option value="">Select Recipient...</option>
                {admins.map(a => <option key={a.id} value={a.id}>{a.name} (Admin)</option>)}
              </select>
              <textarea name="content" placeholder="Type your message here..." required rows={3} className="w-full rounded border p-2 text-sm" />
              <button type="submit" className="bg-primary text-white px-4 py-2 rounded text-sm font-semibold w-full">Send Message</button>
            </form>

            <h3 className="font-semibold text-sm mb-2">My Sent Messages</h3>
            <div className="space-y-2">
              {messages.map(m => (
                <div key={m.id} className="bg-gray-50 p-2 rounded text-xs">
                  <p className="text-[10px] text-gray-500 mb-1">To: {m.receiver.name} | {m.createdAt.toLocaleDateString()}</p>
                  <p>{m.content}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Lodge a Complaint</h2>
            <form action={submitComplaintAction} className="space-y-3 mb-6">
              <input name="subject" placeholder="Subject (e.g. Bullying, Fees)" required className="w-full rounded border p-2 text-sm" />
              <textarea name="description" placeholder="Explain the issue..." required rows={3} className="w-full rounded border p-2 text-sm" />
              <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded text-sm font-semibold w-full">Submit Ticket</button>
            </form>

            <h3 className="font-semibold text-sm mb-2">My Complaints</h3>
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