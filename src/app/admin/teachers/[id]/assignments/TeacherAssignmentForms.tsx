"use client";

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

const classOptions = [
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
];

const fieldClass =
  "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm";

export default function TeacherAssignmentForms({
  teacherId,
  classTeacher,
  subjects,
  assignments,
}: Props) {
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
            <form action={removeClassTeacherAssignment}>
              <input type="hidden" name="teacherId" value={teacherId} />
              <button className="text-sm font-medium text-red-700 underline" type="submit">
                Remove class responsibility
              </button>
            </form>
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-600">No class teacher responsibility assigned.</p>
        )}

        <form action={saveClassTeacherAssignment} className="mt-4 grid gap-3 sm:grid-cols-3">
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
            <button className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" type="submit">
              Save class responsibility
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-primary">Subject teaching assignments</h2>
        <p className="mt-1 text-sm text-gray-600">
          Add the subjects and classes this teacher is responsible for.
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
                <form action={removeTeacherSubjectAssignment}>
                  <input type="hidden" name="teacherId" value={teacherId} />
                  <input type="hidden" name="assignmentId" value={assignment.id} />
                  <button className="text-sm font-medium text-red-700 underline" type="submit">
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

        <form action={addTeacherSubjectAssignment} className="mt-4 grid gap-3 sm:grid-cols-2">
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
            <button className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark" type="submit">
              Add subject assignment
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
