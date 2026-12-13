"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addTeacherSubjectAssignment,
  removeClassTeacherAssignment,
  removeTeacherSubjectAssignment,
  saveClassTeacherAssignment,
} from "./actions";

type SubjectOption = { id: string; name: string };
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
  assignments: SubjectAssignment[];
};

type Feedback = { kind: "success" | "error" | "info"; text: string } | null;

const classOptions = [
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
];

const fieldClass =
  "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm";

function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  const styles = feedback.kind === "error"
    ? "border-red-200 bg-red-50 text-red-800"
    : feedback.kind === "success"
      ? "border-green-200 bg-green-50 text-green-800"
      : "border-blue-200 bg-blue-50 text-blue-800";

  return (
    <p role="status" aria-live="polite" className={`mt-3 rounded border p-3 text-sm ${styles}`}>
      {feedback.text}
    </p>
  );
}

export default function TeacherAssignmentForms({
  teacherId,
  classTeacher,
  subjects,
  assignments,
}: Props) {
  const router = useRouter();
  const [classFeedback, setClassFeedback] = useState<Feedback>(null);
  const [subjectFeedback, setSubjectFeedback] = useState<Feedback>(null);
  const [classBusy, setClassBusy] = useState(false);
  const [subjectBusy, setSubjectBusy] = useState(false);

  async function runClassAction(
    formData: FormData,
    action: (data: FormData) => Promise<void>,
    successMessage: string,
  ) {
    setClassBusy(true);
    setClassFeedback(null);
    try {
      await action(formData);
      setClassFeedback({ kind: "success", text: successMessage });
      router.refresh();
    } catch (error) {
      setClassFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "The class responsibility could not be saved.",
      });
    } finally {
      setClassBusy(false);
    }
  }

  async function runSubjectAction(
    formData: FormData,
    action: (data: FormData) => Promise<void>,
    successMessage: string,
  ) {
    setSubjectBusy(true);
    setSubjectFeedback(null);
    try {
      await action(formData);
      setSubjectFeedback({ kind: "success", text: successMessage });
      router.refresh();
    } catch (error) {
      setSubjectFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "The subject assignment could not be saved.",
      });
    } finally {
      setSubjectBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-primary">Class teacher responsibility</h2>
        <p className="mt-1 text-sm text-gray-600">
          Assign this teacher to lead one class. A class can have only one class teacher.
        </p>

        {classTeacher ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded bg-gray-50 p-3">
            <div>
              <p className="font-medium">{classTeacher.classLevel}</p>
              <p className="text-sm text-gray-600">
                {classTeacher.stream ? `Stream: ${classTeacher.stream}` : "All streams"}
              </p>
            </div>
            <form onSubmit={(event) => {
              event.preventDefault();
              void runClassAction(
                new FormData(event.currentTarget),
                removeClassTeacherAssignment,
                "Class teacher responsibility removed successfully.",
              );
            }}>
              <input type="hidden" name="teacherId" value={teacherId} />
              <button className="text-sm font-medium text-red-700 underline" type="submit" disabled={classBusy}>
                Remove class responsibility
              </button>
            </form>
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-600">No class teacher responsibility assigned.</p>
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

            if (isChangingExisting) {
              const confirmed = window.confirm(
                `This teacher is currently responsible for ${classTeacher!.classLevel}${currentStream ? ` (${currentStream})` : ""}. Changing the assignment to ${nextClass}${nextStream ? ` (${nextStream})` : ""} will replace the current class responsibility. Continue?`,
              );
              if (!confirmed) {
                setClassFeedback({ kind: "info", text: "No changes were made." });
                return;
              }
            }

            return runClassAction(
              formData,
              saveClassTeacherAssignment,
              isChangingExisting
                ? "Class responsibility changed successfully. The previous responsibility was replaced."
                : "Class responsibility saved successfully.",
            );
          }}
          className="mt-4 grid gap-3 sm:grid-cols-3"
        >
          <input type="hidden" name="teacherId" value={teacherId} />
          <label className="text-sm font-medium">
            Class
            <select className={fieldClass} name="classLevel" defaultValue={classTeacher?.classLevel || ""} required>
              <option value="" disabled>Select class</option>
              {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">
            Stream (optional)
            <input className={fieldClass} name="stream" defaultValue={classTeacher?.stream || ""} placeholder="e.g. East" />
          </label>
          <div className="flex items-end">
            <button className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60" type="submit" disabled={classBusy}>
              {classBusy ? "Saving..." : "Save class responsibility"}
            </button>
          </div>
        </form>
        <FeedbackMessage feedback={classFeedback} />
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-primary">Subject teaching assignments</h2>
        <p className="mt-1 text-sm text-gray-600">
          Add the subjects and classes this teacher is responsible for. A teacher may have subject assignments in multiple classes; existing assignments are kept.
        </p>

        {assignments.length ? (
          <div className="mt-4 divide-y divide-gray-200 rounded border border-gray-200">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div>
                  <p className="font-medium">{assignment.subject.name}</p>
                  <p className="text-sm text-gray-600">
                    {assignment.classLevel}{assignment.stream ? ` · ${assignment.stream}` : " · All streams"}
                  </p>
                </div>
                <form onSubmit={(event) => {
                  event.preventDefault();
                  void runSubjectAction(
                    new FormData(event.currentTarget),
                    removeTeacherSubjectAssignment,
                    "Subject assignment removed successfully.",
                  );
                }}>
                  <input type="hidden" name="teacherId" value={teacherId} />
                  <input type="hidden" name="assignmentId" value={assignment.id} />
                  <button className="text-sm font-medium text-red-700 underline" type="submit" disabled={subjectBusy}>
                    Remove
                  </button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded bg-gray-50 p-3 text-sm text-gray-600">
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
              setSubjectFeedback({ kind: "info", text: "This subject is already assigned to this teacher for that class and stream." });
              return;
            }

            const otherClasses = Array.from(new Set(
              assignments
                .filter((item) => item.classLevel !== nextClass)
                .map((item) => item.classLevel),
            ));

            if (otherClasses.length) {
              const confirmed = window.confirm(
                `This teacher already has subject assignments in ${otherClasses.join(", ")}. Add this subject for ${nextClass} as well? Existing assignments will be kept.`,
              );
              if (!confirmed) {
                setSubjectFeedback({ kind: "info", text: "No changes were made. Existing subject assignments are unchanged." });
                return;
              }
            }

            return runSubjectAction(
              formData,
              addTeacherSubjectAssignment,
              `Subject assignment added successfully for ${nextClass}. Existing assignments were kept.`,
            );
          }}
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          <input type="hidden" name="teacherId" value={teacherId} />
          <label className="text-sm font-medium">
            Subject
            <select className={fieldClass} name="subjectId" defaultValue="" required>
              <option value="" disabled>Select subject</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">
            Class
            <select className={fieldClass} name="classLevel" defaultValue="" required>
              <option value="" disabled>Select class</option>
              {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">
            Stream (optional)
            <input className={fieldClass} name="stream" placeholder="Leave blank for all streams" />
          </label>
          <div className="flex items-end">
            <button className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60" type="submit" disabled={subjectBusy}>
              {subjectBusy ? "Saving..." : "Add subject assignment"}
            </button>
          </div>
        </form>
        <FeedbackMessage feedback={subjectFeedback} />
      </section>
    </div>
  );
}
