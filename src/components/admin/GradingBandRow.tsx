"use client";

import { useEffect, useState } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { updateGradeAction, deleteGradeAction, type GradingState } from "@/app/admin/grading/actions";

type Band = { id: string; classGroup: string; minScore: number; maxScore: number; grade: string; comment: string | null };

const initial: GradingState = { error: null, success: false };

export default function GradingBandRow({ band }: { band: Band }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const [updateState, updateAction] = useFormState(updateGradeAction, initial);
  const [deleteState, deleteAction] = useFormState(deleteGradeAction, initial);

  useEffect(() => {
    if (updateState.success || deleteState.success) {
      setEditing(false);
      router.refresh();
    }
  }, [updateState.success, deleteState.success, router]);

  return (
    <tr>
      <td colSpan={5} className="p-0">
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 px-3 py-3 sm:grid-cols-[1fr_auto] sm:items-center sm:px-4">
          <div className="grid min-w-0 grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <span className="text-xs">{band.classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"}</span>
            <span className="font-semibold">{band.minScore} – {band.maxScore}</span>
            <span className="font-bold text-primary">{band.grade}</span>
            <span className="text-gray-600">{band.comment || "—"}</span>
          </div>
          <button type="button" onClick={() => setEditing((value) => !value)} className="min-h-11 justify-self-start rounded-lg px-3 text-xs font-semibold text-primary underline focus:outline-none focus:ring-2 focus:ring-primary sm:justify-self-auto">
            {editing ? "Close" : "Edit / Delete"}
          </button>
        </div>
        {editing && (
          <div className="border-t bg-slate-50 p-4">
            <form action={updateAction} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={band.id} />
              <label className="text-xs font-semibold">Class group
                <select name="classGroup" defaultValue={band.classGroup} className="mt-1 min-h-11 w-full min-w-0 rounded border p-2 text-sm">
                  <option value="EARLY_YEARS">Day Care–Top Class</option>
                  <option value="PRIMARY">P1–P7</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold">Minimum
                  <input name="minScore" type="number" min="0" max="100" required defaultValue={band.minScore} className="mt-1 w-full rounded border p-2 text-sm" />
                </label>
                <label className="text-xs font-semibold">Maximum
                  <input name="maxScore" type="number" min="0" max="100" required defaultValue={band.maxScore} className="mt-1 w-full rounded border p-2 text-sm" />
                </label>
              </div>
              <label className="text-xs font-semibold">Grade
                <input name="grade" required defaultValue={band.grade} className="mt-1 w-full rounded border p-2 text-sm" />
              </label>
              <label className="text-xs font-semibold">Comment
                <input name="comment" defaultValue={band.comment || ""} className="mt-1 w-full rounded border p-2 text-sm" />
              </label>
              <label className="text-xs font-semibold sm:col-span-2">Admin password to confirm changes
                <input name="adminPassword" type="password" autoComplete="current-password" required className="mt-1 w-full rounded border p-2 text-sm" />
              </label>
              {updateState.error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{updateState.error}</p>}
              <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white sm:col-span-2">Save changes</button>
            </form>
            <div className="mt-4 border-t border-red-200 pt-4">
              <p className="mb-2 text-xs text-gray-600">Deleting this band does not delete marks, but reports generated afterwards will no longer find this grade band.</p>
              <form action={deleteAction} className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <input type="hidden" name="id" value={band.id} />
                <label className="text-xs font-semibold">Admin password to confirm deletion
                  <input name="adminPassword" type="password" autoComplete="current-password" required className="mt-1 w-full rounded border p-2 text-sm" />
                </label>
                <button type="submit" className="min-h-11 self-stretch rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 sm:self-end">Delete band</button>
              </form>
              {deleteState.error && <p role="alert" className="mt-2 text-sm text-red-600">{deleteState.error}</p>}
            </div>
          </div>
        )}
      </td>
    </tr>
  );
}
