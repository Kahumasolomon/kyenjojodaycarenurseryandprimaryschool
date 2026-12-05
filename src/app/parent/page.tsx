import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";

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
              gateLogs: { orderBy: { timestamp: "desc" }, take: 3 } // NEW
            }
          },
        },
      },
    },
  });

  if (!guardian) return <div className="p-10 text-center text-red-600">Profile not found.</div>;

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
                
                {/* FEES & GRADES */}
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
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Recent Grades</h3>
                    {learner.marks.length === 0 ? <p className="text-sm text-gray-500">No grades.</p> : (
                      <div className="space-y-1">
                        {learner.marks.slice(0, 3).map(mark => (
                          <div key={mark.id} className="flex justify-between text-sm">
                            <span>{mark.subject.name}</span>
                            <span className="font-bold text-primary">{mark.score}/100</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* TIMETABLE, HOMEWORK & GATE LOGS */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Gate Activity (Today)</h3>
                    {learner.gateLogs.length === 0 ? <p className="text-sm text-gray-500">No gate activity yet today.</p> : (
                      <div className="space-y-2">
                        {learner.gateLogs.map(log => (
                          <div key={log.id} className="flex justify-between bg-gray-50 p-2 rounded text-sm">
                            <span className={log.type === "ARRIVAL" ? "text-green-700 font-semibold" : "text-red-700 font-semibold"}>
                              {log.type}
                            </span>
                            <span className="text-gray-600">{log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <ParentTimetable classLevel={learner.classLevel} />
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

// Helper Component for Timetable
async function ParentTimetable({ classLevel }: { classLevel: string }) {
  const slots = await prisma.timetable.findMany({ where: { classLevel }, orderBy: { startTime: "asc" } });
  if (slots.length === 0) return null;

  return (
    <div>
      <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Class Timetable</h3>
      <div className="space-y-2">
        {slots.slice(0,3).map(slot => (
          <div key={slot.id} className="flex justify-between bg-gray-50 p-2 rounded text-xs">
            <span className="font-medium">{slot.dayOfWeek}</span>
            <span>{slot.startTime}</span>
            <span className="font-semibold text-primary">{slot.subject}</span>
          </div>
        ))}
      </div>
    </div>
  );
}