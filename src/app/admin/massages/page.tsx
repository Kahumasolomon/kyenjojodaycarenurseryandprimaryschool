import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { replyMessageAction, resolveComplaintAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const admin = await requireAdmin();

  // Show messages where admin is EITHER sender or receiver
  const messages = await prisma.message.findMany({
    where: { OR: [{ receiverId: admin.id }, { senderId: admin.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  const complaints = await prisma.complaint.findMany({
    include: { parent: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-2xl font-bold text-primary mb-4">Inbox & Complaints</h1>
        
        <div className="grid gap-6 md:grid-cols-2">
          
          {/* COMPLAINTS */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Complaint Tickets</h2>
            {complaints.length === 0 ? <p className="text-sm text-gray-500">No complaints lodged.</p> : (
              <div className="space-y-3">
                {complaints.map(c => {
                  const hoursOpen = (new Date().getTime() - c.createdAt.getTime()) / (1000 * 60 * 60);
                  const isEscalated = c.status === "OPEN" && hoursOpen > 72;
                  
                  return (
                    <div key={c.id} className={`p-3 rounded border text-sm ${isEscalated ? 'bg-red-50 border-red-300' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-primary">{c.ticketNo}</span>
                        {c.status === "RESOLVED" ? (
                          <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-bold">RESOLVED</span>
                        ) : isEscalated ? (
                          <span className="bg-red-600 text-white px-2 py-0.5 rounded text-xs font-bold animate-pulse">ESCALATED (72H+)</span>
                        ) : (
                          <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs font-bold">OPEN</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mb-2">From: {c.parent.name} | {c.createdAt.toLocaleString()}</p>
                      <p className="font-semibold mb-1">{c.subject}</p>
                      <p className="text-gray-700 mb-3">{c.description}</p>
                      
                      {c.status === "OPEN" && (
                        <form action={resolveComplaintAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <button type="submit" className="bg-gray-800 text-white text-xs px-3 py-1 rounded">Mark as Resolved</button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* MESSAGES */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Direct Messages</h2>
            {messages.length === 0 ? <p className="text-sm text-gray-500">No messages yet.</p> : (
              <div className="space-y-4">
                {messages.map(m => (
                  <div key={m.id} className={`p-3 rounded border text-sm ${m.senderId === admin.id ? 'bg-blue-50 border-blue-100' : 'bg-gray-50 border-gray-100'}`}>
                    <p className="text-xs text-gray-500 mb-1">
                      <span className="font-semibold text-gray-700">{m.sender.name}</span> &rarr; <span className="font-semibold text-gray-700">{m.receiver.name}</span> 
                      <span className="ml-2">({m.createdAt.toLocaleTimeString()})</span>
                    </p>
                    <p className="mb-2">{m.content}</p>
                    
                    {/* Reply Form (only if the message was sent TO the admin) */}
                    {m.receiverId === admin.id && (
                      <form action={replyMessageAction} className="flex gap-2 mt-2">
                        <input type="hidden" name="receiverId" value={m.senderId} />
                        <input name="content" placeholder="Reply..." required className="flex-1 rounded border px-2 py-1 text-xs" />
                        <button type="submit" className="bg-primary text-white px-3 py-1 rounded text-xs">Send</button>
                      </form>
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
}