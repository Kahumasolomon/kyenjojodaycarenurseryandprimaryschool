"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  saveClassSubjectsAction, loadDefaultSubjectsAction, createMasterSubjectAction,
  renameMasterSubjectAction, deleteMasterSubjectAction,
} from "@/app/admin/subjects/actions";

type Subject = { id: string; name: string; code?: string | null };
type Notice = { message: string; type: "success" | "error" };

export default function SubjectAllocationClient({
  classes, subjects, currentClass, assignedIds
}: {
  classes: string[];
  subjects: Subject[];
  currentClass: string;
  assignedIds: string[];
}) {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(assignedIds);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [subjectSearch, setSubjectSearch] = useState("");
  const [managerSearch, setManagerSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [editing, setEditing] = useState<Subject | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmDefaults, setConfirmDefaults] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setSelectedSubjects(assignedIds);
    setSubjectSearch("");
  }, [currentClass, assignedIds.join("|")]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredSubjects = useMemo(
    () => subjects.filter(s => s.name.toLowerCase().includes(subjectSearch.toLowerCase())),
    [subjects, subjectSearch]
  );
  const filteredManagerSubjects = useMemo(
    () => subjects.filter(s => `${s.name} ${s.code || ""}`.toLowerCase().includes(managerSearch.toLowerCase())),
    [subjects, managerSearch]
  );
  const dirty = selectedSubjects.length !== assignedIds.length || selectedSubjects.some(id => !assignedIds.includes(id));

  const toggle = (id: string) => setSelectedSubjects(prev =>
    prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
  );

  async function saveAllocation() {
    setSaving(true);
    try {
      const result = await saveClassSubjectsAction(currentClass, selectedSubjects);
      setNotice(result.success
        ? { message: `Class subjects updated for ${currentClass}.`, type: "success" }
        : { message: result.error || "Could not save these class subjects. Please refresh and try again.", type: "error" });
      if (result.success) router.refresh();
    } catch {
      setNotice({ message: "Could not save these class subjects. Please try again.", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function addSubject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await createMasterSubjectAction(newName, newCode);
      if (!result.success) return setNotice({ message: result.error || "Could not add subject.", type: "error" });
      setNewName(""); setNewCode(""); setShowAdd(false);
      setNotice({ message: "Subject added to the school subject list. It is now available for class allocation.", type: "success" });
      router.refresh();
    } catch {
      setNotice({ message: "Could not add subject. Please try again.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function saveRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const result = await renameMasterSubjectAction(editing.id, editName, editCode);
      if (!result.success) return setNotice({ message: result.error || "Could not rename subject.", type: "error" });
      setEditing(null);
      setNotice({ message: "Subject renamed. Its linked timetable and learning records have been updated.", type: "success" });
      router.refresh();
    } catch {
      setNotice({ message: "Could not rename subject. Please try again.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deleting) return;
    setBusy(true);
    try {
      const result = await deleteMasterSubjectAction(deleting.id, adminPassword);
      if (!result.success) return setNotice({ message: result.error || "Subject was not deleted.", type: "error" });
      setDeleting(null); setAdminPassword("");
      setNotice({ message: `${deleting.name} was deleted from the school-wide subject list.`, type: "success" });
      router.refresh();
    } catch {
      setNotice({ message: "Subject was not deleted. Please try again.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function loadDefaults() {
    setBusy(true);
    try {
      const result = await loadDefaultSubjectsAction();
      setConfirmDefaults(false);
      setNotice(result.success
        ? { message: "Standard subjects checked and added where missing.", type: "success" }
        : { message: "Standard subjects could not be loaded. Please try again.", type: "error" });
      if (result.success) router.refresh();
    } catch {
      setNotice({ message: "Standard subjects could not be loaded. Please try again.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 pb-8">
      {notice && <div role={notice.type === "error" ? "alert" : "status"} className={`fixed inset-x-3 top-20 z-[70] mx-auto flex max-w-xl items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl sm:inset-x-auto sm:right-6 sm:top-24 ${notice.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}>
        <span aria-hidden="true">{notice.type === "success" ? "✓" : "!"}</span><span className="flex-1">{notice.message}</span>
        <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notification" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg leading-none opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">×</button>
      </div>}

      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-800 to-blue-900 p-5 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">Academic setup</p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Class Subjects</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Manage the school subject list, then choose which subjects each class studies.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-52">
            <div className="rounded-xl bg-white/10 p-3"><p className="text-2xl font-bold">{subjects.length}</p><p className="text-xs text-slate-300">School subjects</p></div>
            <div className="rounded-xl bg-white/10 p-3"><p className="text-2xl font-bold">{selectedSubjects.length}</p><p className="text-xs text-slate-300">For {currentClass}</p></div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-bold text-slate-900">School-wide subject list</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Add, rename or permanently delete a subject. Deleting affects the whole school and requires your admin password.</p></div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button type="button" onClick={() => setConfirmDefaults(true)} disabled={busy} className="min-h-11 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50">Load standard</button>
            <button type="button" onClick={() => setShowAdd(v => !v)} className="min-h-11 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500">{showAdd ? "Close form" : "+ Add subject"}</button>
          </div>
        </div>
        {showAdd && <form onSubmit={addSubject} className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <label className="block text-xs font-semibold text-slate-700">Subject name<input value={newName} onChange={e=>setNewName(e.target.value)} required maxLength={80} placeholder="e.g. Agriculture" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/></label>
          <label className="block text-xs font-semibold text-slate-700">Code (optional)<input value={newCode} onChange={e=>setNewCode(e.target.value)} maxLength={20} placeholder="e.g. AGR" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/></label>
          <button disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Adding..." : "Save subject"}</button>
        </form>}
        <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
            <span>Manage existing subjects</span>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">{subjects.length} subjects · Show list</span>
          </summary>
          <div className="mt-3 border-t border-slate-200 pt-3">
            <input value={managerSearch} onChange={e=>setManagerSearch(e.target.value)} placeholder="Find a subject to rename or delete..." className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {filteredManagerSubjects.map(s => <div key={s.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-white p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700">{s.name.slice(0,2).toUpperCase()}</div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{s.name}</p><p className="text-[11px] text-slate-500">{s.code || "No code"}</p></div>
                <button type="button" onClick={()=>{setEditing(s);setEditName(s.name);setEditCode(s.code || "");}} className="min-h-11 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Rename</button>
                <button type="button" onClick={()=>{setDeleting(s);setAdminPassword("");}} aria-label={`Delete ${s.name} school-wide`} className="min-h-11 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">Delete</button>
              </div>)}
              {filteredManagerSubjects.length === 0 && <p className="col-span-full rounded-xl bg-white px-4 py-7 text-center text-sm text-slate-500">No subjects found. Add a new subject above.</p>}
            </div>
          </div>
        </details>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div><h2 className="font-bold text-slate-900">Allocate subjects to a class</h2><p className="mt-1 text-xs text-slate-500">Unchecking a subject here only removes it from this class. It does not delete the school-wide subject.</p></div>
        <div className="mt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Choose class</p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {classes.map(c => <Link key={c} href={`/admin/subjects?class=${encodeURIComponent(c)}`} aria-current={currentClass === c ? "page" : undefined} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${currentClass === c ? "bg-blue-700 text-white shadow-sm" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{c}</Link>)}
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h3 className="text-lg font-bold text-slate-900">Subjects for {currentClass}</h3><p className="text-xs text-slate-500">{selectedSubjects.length} selected</p></div>
          <input value={subjectSearch} onChange={e=>setSubjectSearch(e.target.value)} placeholder="Search available subjects..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 sm:max-w-xs"/>
        </div>
        {subjects.length === 0 ? <div className="mt-4 rounded-xl bg-slate-50 px-4 py-9 text-center"><p className="font-semibold text-slate-700">No school subjects yet</p><p className="mt-1 text-sm text-slate-500">Add subjects in the section above to start allocating them.</p></div> : <>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSubjects.map(s => <label key={s.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${selectedSubjects.includes(s.id) ? "border-blue-300 bg-blue-50" : "border-slate-200 hover:bg-slate-50"}`}>
              <input type="checkbox" checked={selectedSubjects.includes(s.id)} onChange={()=>toggle(s.id)} className="h-5 w-5 shrink-0 rounded border-slate-300 text-blue-700 focus:ring-blue-500"/>
              <span className="text-sm font-medium text-slate-800">{s.name}</span>
              {selectedSubjects.includes(s.id) && <span className="ml-auto text-xs font-semibold text-blue-700">Selected</span>}
            </label>)}
            {filteredSubjects.length === 0 && <p className="col-span-full rounded-xl bg-slate-50 px-4 py-7 text-center text-sm text-slate-500">No matching subjects.</p>}
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">{dirty ? "You have unsaved changes." : "Class allocation is up to date."}</p>
            <button type="button" onClick={saveAllocation} disabled={saving || !dirty} className="min-h-11 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">{saving ? "Saving..." : `Save subjects for ${currentClass}`}</button>
          </div>
        </>}
      </section>

      {editing && <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="rename-subject-title">
        <form onSubmit={saveRename} className="w-full max-w-md space-y-4 rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
          <div><h2 id="rename-subject-title" className="text-lg font-bold text-slate-900">Rename subject</h2><p className="mt-1 text-sm text-slate-500">The new name will be reflected in class allocations and linked timetable and learning records.</p></div>
          <label className="block text-sm font-semibold text-slate-700">Subject name<input value={editName} onChange={e=>setEditName(e.target.value)} required className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base"/></label>
          <label className="block text-sm font-semibold text-slate-700">Subject code (optional)<input value={editCode} onChange={e=>setEditCode(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base"/></label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row"><button type="button" onClick={()=>setEditing(null)} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold">Cancel</button><button disabled={busy} className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">{busy ? "Saving..." : "Save new name"}</button></div>
        </form>
      </div>}

      {deleting && <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="delete-subject-title">
        <form onSubmit={confirmDelete} className="w-full max-w-md space-y-4 rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-xl font-bold text-red-600">!</div>
          <div><h2 id="delete-subject-title" className="text-lg font-bold text-slate-900">Delete {deleting.name} school-wide?</h2><p className="mt-2 text-sm leading-6 text-slate-600">This affects every class and relevant school portal. The system will check for class allocations, teacher assignments, marks, attendance, timetable, homework and learning materials. If any records use this subject, deletion will be blocked to protect school history.</p><p className="mt-2 text-xs font-semibold text-red-700">This action cannot be undone once completed.</p></div>
          <label className="block text-sm font-semibold text-slate-700">Confirm with administrator password<input value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} type="password" required autoComplete="current-password" placeholder="Enter your admin password" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base"/></label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row"><button type="button" onClick={()=>setDeleting(null)} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold">Cancel</button><button disabled={busy || !adminPassword} className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Verifying..." : "Verify & delete subject"}</button></div>
        </form>
      </div>}

      {confirmDefaults && <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="defaults-title">
        <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl"><h2 id="defaults-title" className="text-lg font-bold text-slate-900">Load standard subjects?</h2><p className="mt-2 text-sm leading-6 text-slate-600">This adds any missing standard subjects (English, Mathematics, Science, Social Studies and Religious Education). Existing subjects and class allocations will not be removed.</p><div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row"><button type="button" onClick={()=>setConfirmDefaults(false)} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold">Cancel</button><button type="button" disabled={busy} onClick={loadDefaults} className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">{busy ? "Loading..." : "Load standard subjects"}</button></div></div>
      </div>}
    </div>
  );
}
