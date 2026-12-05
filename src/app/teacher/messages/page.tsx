import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { replyMessageAction } from "@/app/admin/messages/actions";

export const dynamic = "force-dynamic";

export default async function TeacherMessagesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  // Show messages where teacher is EITHER sender or receiver
  const messages = await prisma.message.findMany({
    where: { OR: [{ receiverId: user.id }, { senderId: user.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6 flex gap-4">
        <a href="/teacher" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Attendance</a>
        <a href="/teacher/marks" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Enter Grades</a>
        <a href="/teacher/homework" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Homework</a>
        <a href="/teacher/messages" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white">Inbox</a>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
        <h1 className="text-xl font-bold text-primary mb-4 border-b pb-2">My Inbox</h1>
        
        {messages.length === 0 ? <p className="text-sm text-gray-500">No messages yet.</p> : (
          <div className="space-y-4">
            {messages.map(m => (
              <div key={m.id} className={`p-3 rounded border text-sm ${m.senderId === user.id ? 'bg-blue-50 border-blue-100' : 'bg-gray-50 border-gray-100'}`}>
                <p className="text-xs text-gray-500 mb-1">
                  <span className="font-semibold text-gray-700">{m.sender.name}</span> &rarr; <span className="font-semibold text-gray-700">{m.receiver.name}</span> 
                  <span className="ml-2">({m.createdAt.toLocaleString()})</span>
                </p>
                <p className="mb-2">{m.content}</p>
                
                {/* Reply Form */}
                {m.receiverId === user.id && (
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
  );
}