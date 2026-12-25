"use client";

import { useFormState } from "react-dom";
import {
  addTeacherSubjectAssignmentAction,
  removeClassTeacherAssignmentAction,
  removeTeacherSubjectAssignmentAction,
  saveClassTeacherAssignmentAction,
  type AssignmentState,
} from "./actions";

const initial: AssignmentState = { error: null, success: false };
const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

type Props = {
  teacherId: string;
  userId: string;
  classTeacher: { classLevel: string; stream: string | null } | null;
  subjects: { id: string; name: string }[];
  assignments: { id: string; classLevel: string; stream: string; subject: { name: string } }[];
};

function Feedback({ state }: { state: AssignmentState }) {
  return (
    <>
      {state.error && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
      {state.success && <p className="mt-2 rounded bg-green-50 p-2 text-sm text-green-700">Assignment saved.</p>}
    </>
  );
}

export default function TeacherAssignmentForms({ teacherId, userId, classTeacher, subjects, assignments }: Props) {
  const [classState, classAction] = useFormState(saveClassTeacherAssignmentAction, initial);
  const [subjectState, subjectAction] = useFormState(addTeacherSubjectAssignmentAction, initial);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border bg-white p-5">
        <h2 className="text-lg font-bold text-primary">Class Teacher responsibility</h2>
        <p className="mt-1 text-sm text-gray-600">A teacher can be Class Teacher for only one class, and each class can have only one Class Teacher at a time.</p>
        <form action={classAction} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input type="hidden" name="teacherId" value={teacherId} />
          <input type="hidden" name="userId" value={userId} />
          <select name="classLevel" defaultValue={classTeacher?.classLevel || ""} required className="min-h-11 w-full min-w-0 rounded border p-2">
            <option value="">Select class...</option>
            {classes.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input name="stream" defaultValue={classTeacher?.stream || ""} placeholder="Stream (optional)" className="min-h-11 w-full min-w-0 rounded border p-2" />
          <button className="min-h-11 w-full rounded bg-primary px-4 py-2 font-semibold text-white sm:w-auto" type="submit">Save Class Teacher</button>
        </form>
        <Feedback state={classState} />
        {classTeacher && (
          <form action={removeClassTeacherAssignmentAction} className="mt-3">
            <input type="hidden" name="teacherId" value={teacherId} />
            <input type="hidden" name="userId" value={userId} />
            <button className="text-sm text-red-700 underline" type="submit">Remove Class Teacher responsibility</button>
          </form>
        )}
      </section>

      <section className="rounded-lg border bg-white p-5">
        <h2 className="text-lg font-bold text-primary">Subject Teacher assignments</h2>
        <p className="mt-1 text-sm text-gray-600">A teacher can teach multiple subjects across multiple classes. A subject must first be allocated to the class under Admin → Subjects.</p>
        <form action={subjectAction} className="mt-4 grid gap-3 sm:grid-cols-4">
          <input type="hidden" name="teacherId" value={teacherId} />
          <input type="hidden" name="userId" value={userId} />
          <select name="subjectId" required className="min-h-11 w-full min-w-0 rounded border p-2">
            <option value="">Select subject...</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
          <select name="classLevel" required className="min-h-11 w-full min-w-0 rounded border p-2">
            <option value="">Select class...</option>
            {classes.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input name="stream" placeholder="Stream (optional)" className="min-h-11 w-full min-w-0 rounded border p-2" />
          <button className="min-h-11 w-full rounded bg-primary px-4 py-2 font-semibold text-white sm:w-auto" type="submit">Add subject</button>
        </form>
        <Feedback state={subjectState} />
        <div className="mt-4 divide-y">
          {assignments.map((assignment) => (
            <div key={assignment.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <span className="min-w-0 flex-1 break-words"><strong>{assignment.subject.name}</strong> — {assignment.classLevel}{assignment.stream ? ` / ${assignment.stream}` : ""}</span>
              <form action={removeTeacherSubjectAssignmentAction} className="shrink-0">
                <input type="hidden" name="id" value={assignment.id} />
                <input type="hidden" name="teacherId" value={teacherId} />
                <input type="hidden" name="userId" value={userId} />
                <button className="text-red-700 underline" type="submit">Remove</button>
              </form>
            </div>
          ))}
          {assignments.length === 0 && <p className="py-3 text-sm text-gray-500">No subject assignments yet.</p>}
        </div>
      </section>
    </div>
  );
}
