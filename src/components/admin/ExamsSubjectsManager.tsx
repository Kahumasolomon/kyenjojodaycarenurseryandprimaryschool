"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createSubjectAction, createClassAssessmentAction, updateSubjectAction, deleteSubjectAction,
  updateExamAction, deleteExamAction, type ExamState,
} from "@/app/admin/exams/actions";

type Subject = { id: string; name: string; code: string | null };
type Exam = { id: string; name: string; term: string; year: number; academicTermId: string | null; classLevel: string | null; subjectId: string | null; stream: string; createdAt: Date };
type AcademicTermOption = { id: string; name: string; academicYearId: string; academicYear: { name: string } };
type ClassSubjectOption = { classLevel: string; subjectId: string; subject: { name: string } };

const empty: ExamState = { error: null, success: false };

export default function ExamsSubjectsManager({ subjects, exams, classSubjects, terms }: { subjects: Subject[]; exams: Exam[]; classSubjects: ClassSubjectOption[]; terms: AcademicTermOption[] }) {
  const [tab, setTab] = useState<"subjects" | "exams">("subjects");
  const [query, setQuery] = useState("");
  const [editingSubject, setEditingSubject] = useState<string | null>(null);
  const [editingExam, setEditingExam] = useState<string | null>(null);
  const [deleteSubject, setDeleteSubject] = useState<Subject | null>(null);
  const [deleteExam, setDeleteExam] = useState<Exam | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const filteredSubjects = useMemo(() => subjects.filter(s => `${s.name} ${s.code || ""}`.toLowerCase().includes(query.toLowerCase())), [subjects, query]);
  const filteredExams = useMemo(() => exams.filter(e => `${e.name} ${e.term} ${e.year}`.toLowerCase().includes(query.toLowerCase())), [exams, query]);

  function run(action: (fd: FormData) => Promise<ExamState>, form: HTMLFormElement, done: () => void) {
    const fd = new FormData(form);
    setError(null); setFeedback(null);
    startTransition(async () => {
      try {
        const result = await action(fd);
        if (result.success) {
          setFeedback("Changes saved successfully.");
          done();
          router.refresh();
        } else setError(result.error || "Something went wrong. Please try again.");
      } catch {
        setError("The change could not be completed. Please try again.");
      }
    });
  }

  function createSubject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    setError(null); setFeedback(null);
    startTransition(async () => {
      const result = await createSubjectAction(empty, fd);
      if (result.success) { form.reset(); setFeedback("Subject added successfully."); router.refresh(); }
      else setError(result.error);
    });
  }

  function createExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    setError(null); setFeedback(null);
    startTransition(async () => {
      const result = await createClassAssessmentAction(empty, fd);
      if (result.success) { form.reset(); setFeedback("Exam created successfully."); router.refresh(); }
      else setError(result.error);
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <header className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 p-5 text-white sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Academic setup</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Exams &amp; Subjects</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Manage the subjects taught across classes and the exams used for learner assessments.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/10 p-3"><p className="text-2xl font-bold">{subjects.length}</p><p className="text-xs text-slate-300">Subjects</p></div>
          <div className="rounded-xl bg-white/10 p-3"><p className="text-2xl font-bold">{exams.length}</p><p className="text-xs text-slate-300">Exams</p></div>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 sm:inline-flex">
          <button type="button" onClick={() => {setTab("subjects");setQuery("");setError(null);}} className={`min-h-11 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tab === "subjects" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>Subjects ({subjects.length})</button>
          <button type="button" onClick={() => {setTab("exams");setQuery("");setError(null);}} className={`min-h-11 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tab === "exams" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>Exams ({exams.length})</button>
        </div>
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Search</span>
          <span className="pointer-events-none absolute left-3 top-2.5 text-slate-400">⌕</span>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab === "subjects" ? "Search subjects..." : "Search exams..."} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </label>
      </div>

      {feedback && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {tab === "subjects" ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">Add a subject</h2>
            <p className="mt-1 text-sm text-slate-500">Add a subject to the school-wide master list.</p>
            <form onSubmit={createSubject} className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-slate-700">Subject name<input name="name" required placeholder="e.g. Mathematics" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
              <label className="block text-sm font-medium text-slate-700">Subject code <span className="font-normal text-slate-400">(optional)</span><input name="code" placeholder="e.g. MTH" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
              <button disabled={pending} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">{pending ? "Saving..." : "Add subject"}</button>
            </form>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">Subject list</h2><p className="text-sm text-slate-500">Rename subjects without losing linked records.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{filteredSubjects.length} shown</span></div>
            <div className="space-y-2">
              {filteredSubjects.map(s => <div key={s.id} className="rounded-xl border border-slate-100 p-3">
                {editingSubject === s.id ? <form onSubmit={e=>{e.preventDefault();run(updateSubjectAction,e.currentTarget,()=>setEditingSubject(null));}} className="space-y-3">
                  <input type="hidden" name="id" value={s.id}/>
                  <input name="name" defaultValue={s.name} required aria-label="Subject name" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/>
                  <input name="code" defaultValue={s.code || ""} aria-label="Subject code" placeholder="Subject code (optional)" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/>
                  <div className="flex gap-2"><button disabled={pending} className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Save</button><button type="button" onClick={()=>setEditingSubject(null)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button></div>
                </form> : <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">{s.name.slice(0,2).toUpperCase()}</div>
                  <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto"><p className="truncate font-semibold text-slate-800">{s.name}</p><p className="text-xs text-slate-500">{s.code || "No code assigned"}</p></div>
                  <button type="button" onClick={()=>{setEditingSubject(s.id);setError(null);}} className="min-h-11 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:flex-none">Rename</button>
                  <button type="button" onClick={()=>{setDeleteSubject(s);setError(null);}} aria-label={`Delete ${s.name}`} className="min-h-11 flex-1 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 sm:flex-none">Delete</button>
                </div>}
              </div>)}
              {filteredSubjects.length === 0 && <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No matching subjects found.</p>}
            </div>
          </section>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">Set up a class assessment</h2><p className="mt-1 text-sm text-slate-500">Create Beginning-of-Term, Mid-Term or End-of-Term assessments for every subject allocated to the selected class. Subject teachers will then see their assigned subjects automatically.</p>
            <form onSubmit={createExam} className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-slate-700">Class<select name="classLevel" required defaultValue="" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base"><option value="" disabled>Select class</option>{Array.from(new Set(classSubjects.map(x=>x.classLevel))).map(c=><option key={c} value={c}>{c}</option>)}</select></label>
              <label className="block text-sm font-medium text-slate-700">Exam type<select name="name" required defaultValue="End of Term" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base"><option>Beginning of Term</option><option>Mid-Term</option><option>End of Term</option></select></label>
              <label className="block text-sm font-medium text-slate-700">Academic term<select name="academicTermId" required defaultValue="" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base"><option value="" disabled>Select academic year and term</option>{terms.map(term=><option key={term.id} value={term.id}>{term.academicYear.name} · {term.name}</option>)}</select></label>
              <button disabled={pending} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">{pending ? "Creating..." : "Create assessments for class"}</button>
            </form>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">Exam list</h2><p className="text-sm text-slate-500">Update exam details or remove unused exams.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{filteredExams.length} shown</span></div>
            <div className="space-y-2">
              {filteredExams.map(ex => <div key={ex.id} className="rounded-xl border border-slate-100 p-3">
                {editingExam === ex.id ? <form onSubmit={e=>{e.preventDefault();run(updateExamAction,e.currentTarget,()=>setEditingExam(null));}} className="space-y-2">
                  <input type="hidden" name="id" value={ex.id}/>
                  <select name="name" defaultValue={ex.name} required aria-label="Exam type" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option>Beginning of Term</option><option>Mid-Term</option><option>End of Term</option></select>
                  <div className="grid grid-cols-2 gap-2"><select name="classLevel" defaultValue={ex.classLevel || ""} required aria-label="Class" className="min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm">{Array.from(new Set(classSubjects.map(x=>x.classLevel))).map(c=><option key={c} value={c}>{c}</option>)}</select><select name="subjectId" defaultValue={ex.subjectId || ""} required aria-label="Subject" className="min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm">{classSubjects.map(x=><option key={x.subjectId} value={x.subjectId}>{x.subject.name}</option>)}</select></div>
                  <input name="stream" defaultValue={ex.stream || ""} placeholder="Stream (optional)" aria-label="Stream" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"/>
                  <label className="block text-xs font-semibold text-slate-600">Academic term<select name="academicTermId" defaultValue={ex.academicTermId || ""} required aria-label="Academic term" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">{terms.map(term=><option key={term.id} value={term.id}>{term.academicYear.name} · {term.name}</option>)}</select></label>
                  <div className="flex gap-2"><button disabled={pending} className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Save</button><button type="button" onClick={()=>setEditingExam(null)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button></div>
                </form> : <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">▤</div>
                  <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto"><p className="truncate font-semibold text-slate-800">{ex.name}</p><p className="text-xs text-slate-500">{ex.classLevel || "Unassigned"} · {classSubjects.find(x=>x.subjectId===ex.subjectId)?.subject.name || "Subject not assigned"} · {ex.term} · {ex.year}</p></div>
                  <button type="button" onClick={()=>{setEditingExam(ex.id);setError(null);}} className="min-h-10 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none">Edit</button>
                  <button type="button" onClick={()=>{setDeleteExam(ex);setError(null);}} className="min-h-10 flex-1 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 sm:flex-none">Delete</button>
                </div>}
              </div>)}
              {filteredExams.length === 0 && <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No matching exams found.</p>}
            </div>
          </section>
        </div>
      )}

      {deleteSubject && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="delete-subject-title">
        <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">!</div>
          <h2 id="delete-subject-title" className="text-lg font-bold text-slate-900">Delete {deleteSubject.name}?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">This is a school-wide change. The system will first verify your administrator password and check for class allocations, teacher assignments, marks, attendance, timetables, homework and learning materials. A subject with linked records will not be deleted.</p>
          <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;run(deleteSubjectAction,form,()=>setDeleteSubject(null));}} className="mt-4 space-y-3">
            <input type="hidden" name="id" value={deleteSubject.id}/>
            <label className="block text-sm font-medium text-slate-700">Administrator password<input name="password" type="password" required autoComplete="current-password" placeholder="Re-enter your password" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-base outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"/></label>
            <div className="flex flex-col-reverse gap-2 sm:flex-row"><button type="button" onClick={()=>setDeleteSubject(null)} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Cancel</button><button disabled={pending} className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Checking..." : "Verify & delete"}</button></div>
          </form>
        </div>
      </div>}

      {deleteExam && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="delete-exam-title">
        <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-xl text-amber-700">!</div>
          <h2 id="delete-exam-title" className="text-lg font-bold text-slate-900">Delete {deleteExam.name}?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">The system will check whether learner marks are linked to this exam. Exams with recorded marks cannot be deleted, to protect assessment history.</p>
          <form onSubmit={e=>{e.preventDefault();run(deleteExamAction,e.currentTarget,()=>setDeleteExam(null));}} className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
            <input type="hidden" name="id" value={deleteExam.id}/>
            <button type="button" onClick={()=>setDeleteExam(null)} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Cancel</button><button disabled={pending} className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Checking..." : "Delete exam"}</button>
          </form>
        </div>
      </div>}
    </div>
  );
}
