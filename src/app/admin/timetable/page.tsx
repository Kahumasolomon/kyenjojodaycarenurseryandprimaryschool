import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import TimetableForm from "@/components/admin/TimetableForm";
import { createSlotAction, deleteSlotAction } from "./actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminTimetablePage() {
  await requireAdmin();
  const slots = await prisma.timetable.findMany({
    orderBy: [{ classLevel: "asc" }, { dayOfWeek: "asc" }, { startTime: "asc" }]
  });

  // Group by class
  const grouped: Record<string, typeof slots> = {};
  for (const slot of slots) {
    if (!grouped[slot.classLevel]) grouped[slot.classLevel] = [];
    grouped[slot.classLevel].push(slot);
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-primary mb-6">Class Timetables</h1>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <TimetableForm action={createSlotAction} />
        </div>
        <div className="md:col-span-2 space-y-6">
          {Object.entries(grouped).map(([classLevel, classSlots]) => (
            <div key={classLevel} className="bg-white rounded border border-gray-200 overflow-hidden">
              <div className="bg-primary text-white px-4 py-2 font-semibold">Class {classLevel}</div>
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-3 py-2">Day</th>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Subject</th>
                    <th className="px-3 py-2">Teacher</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {classSlots.map(slot => (
                    <tr key={slot.id}>
                      <td className="px-3 py-2 font-medium">{slot.dayOfWeek}</td>
                      <td className="px-3 py-2 text-gray-600">{slot.startTime} - {slot.endTime}</td>
                      <td className="px-3 py-2">{slot.subject}</td>
                      <td className="px-3 py-2 text-gray-500">{slot.teacher || "-"}</td>
                      <td className="px-3 py-2 text-right">
                        <ConfirmSubmitButton action={deleteSlotAction} fields={{ id: slot.id }} title="Delete this timetable slot?" message={`This removes ${slot.subject} from ${classLevel}'s timetable on ${slot.dayOfWeek}.`} confirmLabel="Delete slot" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          {slots.length === 0 && <p className="text-sm text-gray-500">No timetable slots added yet.</p>}
        </div>
      </div>
    </div>
  );
}