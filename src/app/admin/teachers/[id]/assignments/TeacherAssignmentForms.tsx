"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addTeacherSubjectAssignment,
  removeClassTeacherAssignment,
  removeTeacherSubjectAssignment,
  saveClassTeacherAssignment,
  type AssignmentActionResult,
} from "./actions";

type SubjectOption = { id: string; name: string };
type StreamOption = { id: string; classLevel: string; name: string };
type ClassTeacher = { id: string; classLevel: string; stream: string | null } | null;
type SubjectAssignment = {
  id: string;
  subjectId: string;
  classLevel: string;
  stream: string;
  subject: { name: string };
};

type Props = {
  teacherId: string;
  userId: string;
  classTeacher: ClassTeacher;
  subjects: SubjectOption[];
  subjectsByClass: Record<string, string[]>;
  assignments: SubjectAssignment[];
  streams: StreamOption[];
};

type Feedback = { kind: "success" | "error" | "info"; text: string } | null;
type Confirmation = {
  kind: "class" | "subject" | "remove-class" | "remove-subject";
  formData: FormData;
  title: string;
  description: string;
  confirmLabel: string;
  successMessage: string;
};

const classOptions = [
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
];

const fieldClass =
  "mt-1 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;

  const styles = feedback.kind === "error"
    ? "border-red-200 bg-red-50 text-red-800"
    : feedback.kind === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-sky-200 bg-sky-50 text-sky-900";

  const heading = feedback.kind === "error"
    ? "Could not complete the change"
    : feedback.kind === "success"
      ? "Saved successfully"
      : "No changes made";

  return (
    <div
      role={feedback.kind === "error" ? "alert" : "status"}
      aria-live={feedback.kind === "error" ? "assertive" : "polite"}
      className={"mt-4 flex min-w-0 items-start gap-3 rounded-xl border p-3 sm:p-4 " + styles}
    >
      <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/80 text-sm font-bold">
        {feedback.kind === "error" ? "!" : feedback.kind === "success" ? "✓" : "i"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{heading}</p>
        <p className="mt-0.5 break-words text-sm leading-5">{feedback.text}</p>
      </div>
    </div>
  );
}

function ConfirmationDialog({
  confirmation,
  busy,
  onCancel,
  onConfirm,
}: {
  confirmation: Confirmation | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!confirmation) return null;

  const destructive = confirmation.kind === "remove-class" || confirmation.kind === "remove-subject";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="assignment-confirm-title"
        aria-describedby="assignment-confirm-description"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={destructive
                ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-lg font-bold text-red-700"
                : "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-700"}
            >
              {destructive ? "!" : "?"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Please confirm</p>
              <h3 id="assignment-confirm-title" className="mt-1 text-lg font-bold leading-6 text-slate-900">
                {confirmation.title}
              </h3>
              <p id="assignment-confirm-description" className="mt-2 break-words text-sm leading-6 text-slate-600">
                {confirmation.description}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 p-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={destructive
              ? "min-h-11 w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              : "min-h-11 w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"}
          >
            {busy ? "Please wait..." : confirmation.confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function TeacherAssignmentForms({
  teacherId,
  classTeacher,
  subjects,
  subjectsByClass,
  assignments,
  streams,
}: Props) {
  const router = useRouter();
  const [classFeedback, setClassFeedback] = useState<Feedback>(null);
  const [subjectFeedback, setSubjectFeedback] = useState<Feedback>(null);
  const [classBusy, setClassBusy] = useState(false);
  const [subjectBusy, setSubjectBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [selectedClass, setSelectedClass] = useState("");
  const [classTeacherClass, setClassTeacherClass] = useState(classTeacher?.classLevel || "");
  const [classTeacherStream, setClassTeacherStream] = useState(classTeacher?.stream || "");
  const [selectedSubjectStream, setSelectedSubjectStream] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const availableSubjects = subjects.filter(subject => (subjectsByClass[selectedClass] || []).includes(subject.id));

  async function runClassAction(
    formData: FormData,
    action: (data: FormData) => Promise<AssignmentActionResult>,
    successMessage: string,
  ) {
    setClassBusy(true);
    setClassFeedback(null);
    try {
      const result = await action(formData);
      if (!result.ok) {
        setClassFeedback({ kind: "error", text: result.message });
        setConfirmation(null);
        return;
      }
      setClassFeedback({ kind: "success", text: successMessage || result.message });
      setConfirmation(null);
      router.refresh();
    } catch (error) {
      setClassFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "The class responsibility could not be saved. Please try again.",
      });
      setConfirmation(null);
    } finally {
      setClassBusy(false);
    }
  }

  async function runSubjectAction(
    formData: FormData,
    action: (data: FormData) => Promise<AssignmentActionResult>,
    successMessage: string,
  ) {
    setSubjectBusy(true);
    setSubjectFeedback(null);
    try {
      const result = await action(formData);
      if (!result.ok) {
        setSubjectFeedback({ kind: "error", text: result.message });
        setConfirmation(null);
        return;
      }
      setSubjectFeedback({ kind: "success", text: successMessage || result.message });
      setConfirmation(null);
      router.refresh();
    } catch (error) {
      setSubjectFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "The subject assignment could not be saved. Please try again.",
      });
      setConfirmation(null);
    } finally {
      setSubjectBusy(false);
    }
  }

  function confirmPendingChange() {
    if (!confirmation) return;
    const pending = confirmation;
    if (pending.kind === "class") {
      void runClassAction(pending.formData, saveClassTeacherAssignment, pending.successMessage);
    } else if (pending.kind === "remove-class") {
      void runClassAction(pending.formData, removeClassTeacherAssignment, pending.successMessage);
    } else if (pending.kind === "subject") {
      void runSubjectAction(pending.formData, addTeacherSubjectAssignment, pending.successMessage);
    } else {
      void runSubjectAction(pending.formData, removeTeacherSubjectAssignment, pending.successMessage);
    }
  }

  const confirmationBusy = confirmation?.kind === "class" || confirmation?.kind === "remove-class" ? classBusy : subjectBusy;

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-6">
      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="text-lg font-semibold text-primary">Class teacher responsibility</h2>
          <p className="mt-1 text-sm leading-5 text-gray-600">
            Assign this teacher to lead one class or stream. Each stream can have its own class teacher, and this teacher can lead one class or stream at a time.
          </p>
        </div>

        {classTeacher ? (
          <div className="mt-4 flex min-w-0 flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-semibold text-gray-900">{classTeacher.classLevel}</p>
              <p className="mt-0.5 text-sm text-gray-600">
                {classTeacher.stream ? "Stream: " + classTeacher.stream : "All streams"}
              </p>
            </div>
            <form onSubmit={(event) => {
              event.preventDefault();
              setClassFeedback(null);
              setConfirmation({
                kind: "remove-class",
                formData: new FormData(event.currentTarget),
                title: "Remove class teacher responsibility?",
                description: "This will remove " + classTeacher.classLevel + (classTeacher.stream ? " (" + classTeacher.stream + ")" : "") + " as this teacher's class-teacher responsibility. Subject assignments will not be changed.",
                confirmLabel: "Remove responsibility",
                successMessage: "The class teacher responsibility has been removed.",
              });
            }} className="w-full sm:w-auto">
              <input type="hidden" name="teacherId" value={teacherId} />
              <button className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 sm:w-auto" type="submit" disabled={classBusy}>
                {classBusy ? "Working..." : "Remove responsibility"}
              </button>
            </form>
          </div>
        ) : (
          <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
            No class teacher responsibility is assigned yet.
          </p>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            const nextClass = String(formData.get("classLevel") || "");
            const nextStream = String(formData.get("stream") || "").trim();
            const currentStream = classTeacher?.stream || "";
            const isChangingExisting = Boolean(
              classTeacher &&
              (classTeacher.classLevel !== nextClass || currentStream !== nextStream),
            );

            if (isChangingExisting && classTeacher) {
              setClassFeedback(null);
              setConfirmation({
                kind: "class",
                formData,
                title: "Change class teacher responsibility?",
                description:
                  "This teacher is currently responsible for " +
                  classTeacher.classLevel +
                  (currentStream ? " (" + currentStream + ")" : "") +
                  ". Saving will replace that responsibility with " +
                  nextClass +
                  (nextStream ? " (" + nextStream + ")" : "") +
                  ". The previous class responsibility will no longer be assigned to this teacher.",
                confirmLabel: "Confirm change",
                successMessage: "The class teacher responsibility has been changed to " + nextClass + (nextStream ? " (" + nextStream + ")" : "") + ".",
              });
              return;
            }

            void runClassAction(
              formData,
              saveClassTeacherAssignment,
              "The class teacher responsibility has been saved for " + nextClass + ".",
            );
          }}
          className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <input type="hidden" name="teacherId" value={teacherId} />
          <label className="min-w-0 text-sm font-medium text-gray-700">
            Class
            <select className={fieldClass} name="classLevel" value={classTeacherClass} onChange={(event) => { setClassTeacherClass(event.target.value); setClassTeacherStream(""); }} required>
              <option value="" disabled>Select class</option>
              {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-sm font-medium text-gray-700">
            Stream
            <select className={fieldClass} name="stream" value={classTeacherStream} onChange={(event) => setClassTeacherStream(event.target.value)} required={streams.some((stream) => stream.classLevel === classTeacherClass)}>
              <option value="">{streams.some((stream) => stream.classLevel === classTeacherClass) ? "Select stream" : "All streams"}</option>
              {streams.filter((stream) => stream.classLevel === classTeacherClass).map((stream) => <option key={stream.id} value={stream.name}>{stream.name}</option>)}
              {classTeacher?.stream && classTeacher.classLevel === classTeacherClass && !streams.some((stream) => stream.classLevel === classTeacherClass && stream.name === classTeacher.stream) && <option value={classTeacher.stream}>{classTeacher.stream} (current)</option>}
            </select>
            <span className="mt-1 block text-xs font-normal text-gray-500">Choose the stream this teacher leads, or leave as All streams.</span>
          </label>
          <div className="flex min-w-0 items-end">
            <button className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={classBusy || Boolean(confirmation)}>
              {classBusy ? "Saving..." : "Save class responsibility"}
            </button>
          </div>
        </form>
        <FeedbackMessage feedback={classFeedback} />
      </section>

      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="text-lg font-semibold text-primary">Subject teaching assignments</h2>
          <p className="mt-1 text-sm leading-5 text-gray-600">
            Add the subjects and classes this teacher teaches. A teacher may have subject assignments in several classes; existing assignments are kept when another class is added.
          </p>
        </div>

        {assignments.length ? (
          <div className="mt-4 divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="flex min-w-0 flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-gray-900">{assignment.subject.name}</p>
                  <p className="mt-0.5 text-sm text-gray-600">
                    {assignment.classLevel}{assignment.stream ? " · " + assignment.stream : " · All streams"}
                  </p>
                </div>
                <form onSubmit={(event) => {
                  event.preventDefault();
                  setSubjectFeedback(null);
                  setConfirmation({
                    kind: "remove-subject",
                    formData: new FormData(event.currentTarget),
                    title: "Remove this subject assignment?",
                    description: "This will remove " + assignment.subject.name + " for " + assignment.classLevel + (assignment.stream ? " (" + assignment.stream + ")" : "") + ". Other subject and class assignments will remain unchanged.",
                    confirmLabel: "Remove assignment",
                    successMessage: "The " + assignment.subject.name + " assignment for " + assignment.classLevel + " has been removed.",
                  });
                }} className="w-full sm:w-auto">
                  <input type="hidden" name="teacherId" value={teacherId} />
                  <input type="hidden" name="assignmentId" value={assignment.id} />
                  <button className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 sm:w-auto" type="submit" disabled={subjectBusy}>
                    {subjectBusy ? "Working..." : "Remove"}
                  </button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
            No subject assignments have been added yet.
          </p>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            const nextClass = String(formData.get("classLevel") || "");
            const nextSubjectId = String(formData.get("subjectId") || "");
            const nextStream = String(formData.get("stream") || "").trim();
            const duplicate = assignments.some((item) =>
              item.subjectId === nextSubjectId &&
              item.classLevel === nextClass &&
              item.stream === nextStream
            );

            if (duplicate) {
              setSubjectFeedback({ kind: "info", text: "This subject is already assigned to this teacher for the selected class and stream. No duplicate was added." });
              return;
            }

            const alreadyHasTargetClass = assignments.some((item) => item.classLevel === nextClass);
            const existingClasses = Array.from(new Set(assignments.map((item) => item.classLevel)));

            if (!alreadyHasTargetClass && existingClasses.length) {
              setSubjectFeedback(null);
              setConfirmation({
                kind: "subject",
                formData,
                title: "Add this teacher to another class?",
                description:
                  "This teacher already has subject assignments in " +
                  existingClasses.join(", ") +
                  ". You are adding " +
                  (subjects.find((subject) => subject.id === nextSubjectId)?.name || "this subject") +
                  " for " +
                  nextClass +
                  (nextStream ? " (" + nextStream + ")" : "") +
                  ". The existing class and subject assignments will be kept.",
                confirmLabel: "Add assignment",
                successMessage: "The subject assignment has been added for " + nextClass + (nextStream ? " (" + nextStream + ")" : "") + ". Existing assignments were kept.",
              });
              return;
            }

            void runSubjectAction(
              formData,
              addTeacherSubjectAssignment,
              "The subject assignment has been saved for " + nextClass + ".",
            );
          }}
          className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2"
        >
          <input type="hidden" name="teacherId" value={teacherId} />
          <label className="min-w-0 text-sm font-medium text-gray-700">
            Class
            <select
              className={fieldClass}
              name="classLevel"
              value={selectedClass}
              onChange={(event) => {
                setSelectedClass(event.target.value);
                setSelectedSubject("");
                setSelectedSubjectStream("");
                setSubjectFeedback(null);
              }}
              required
            >
              <option value="" disabled>Select class first</option>
              {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-sm font-medium text-gray-700">
            Subject
            <select
              className={fieldClass}
              name="subjectId"
              value={selectedSubject}
              onChange={(event) => setSelectedSubject(event.target.value)}
              disabled={!selectedClass || availableSubjects.length === 0}
              required
            >
              <option value="" disabled>
                {!selectedClass ? "Select a class first" : availableSubjects.length ? "Select subject for " + selectedClass : "No subjects allocated to " + selectedClass}
              </option>
              {availableSubjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
            <span className="mt-1 block text-xs font-normal text-gray-500">
              {!selectedClass ? "Choose a class to see its allocated subjects." : availableSubjects.length ? availableSubjects.length + " subject(s) allocated to " + selectedClass + "." : "Ask Admin to allocate subjects to this class in Class Subjects."}
            </span>
          </label>
          <label className="min-w-0 text-sm font-medium text-gray-700">
            Stream
            <select className={fieldClass} name="stream" value={selectedSubjectStream} onChange={(event) => setSelectedSubjectStream(event.target.value)}>
              <option value="">All streams</option>
              {streams.filter((stream) => stream.classLevel === selectedClass).map((stream) => <option key={stream.id} value={stream.name}>{stream.name}</option>)}
            </select>
          </label>
          <div className="flex min-w-0 items-end">
            <button className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={subjectBusy || Boolean(confirmation)}>
              {subjectBusy ? "Saving..." : "Add subject assignment"}
            </button>
          </div>
        </form>
        <FeedbackMessage feedback={subjectFeedback} />
      </section>

      <ConfirmationDialog
        confirmation={confirmation}
        busy={Boolean(confirmationBusy)}
        onCancel={() => {
          if (confirmationBusy) return;
          if (confirmation?.kind === "class" || confirmation?.kind === "remove-class") {
            setClassFeedback({ kind: "info", text: "No changes were made. The existing class responsibility remains in place." });
          } else if (confirmation?.kind === "subject" || confirmation?.kind === "remove-subject") {
            setSubjectFeedback({ kind: "info", text: "No changes were made. All existing subject assignments remain in place." });
          }
          setConfirmation(null);
        }}
        onConfirm={confirmPendingChange}
      />
    </div>
  );
}
