"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { LearnerState } from "@/app/admin/learners/actions";

export default function LearnerForm({ action }: { action: (prev: LearnerState, fd: FormData) => Promise<LearnerState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/learners");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-8 bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
      
      {/* SECTION 1: BIO */}
      <div>
        <h2 className="text-lg font-bold text-primary border-b pb-2 mb-4">1. Learner Bio & Photo</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm font-medium">Learner Photo (Max 5MB)</label>
            <input name="photo" type="file" accept="image/*" className="mt-1 w-full text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Admission Number</label>
            <input name="admissionNo" required placeholder="e.g. KDC-001" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">First Name</label>
            <input name="firstName" required className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Middle Name</label>
            <input name="middleName" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Last Name</label>
            <input name="lastName" required className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Sex</label>
            <select name="sex" className="mt-1 w-full rounded border p-2 text-sm">
              <option value="">Select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Date of Birth</label>
            <input type="date" name="dateOfBirth" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Religion</label>
            <input name="religion" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Nationality</label>
            <input name="nationality" defaultValue="Ugandan" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
      </div>

      {/* SECTION 2: CLASS */}
      <div>
        <h2 className="text-lg font-bold text-primary border-b pb-2 mb-4">2. Class & Transport</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium">Class Level</label>
            <select name="classLevel" required className="mt-1 w-full rounded border p-2 text-sm">
              <option value="">Select Class...</option>
              <option value="Daycare">Daycare</option>
              <option value="Baby Class">Baby Class</option>
              <option value="Middle Class">Middle Class</option>
              <option value="Top Class">Top Class</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
              <option value="P4">P4</option>
              <option value="P5">P5</option>
              <option value="P6">P6</option>
              <option value="P7">P7</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Stream (Optional)</label>
            <input name="stream" placeholder="e.g. East, West" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Bus Route (Optional)</label>
            <input name="busRoute" placeholder="e.g. Route A" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
      </div>

      {/* SECTION 3: LOCATION */}
      <div>
        <h2 className="text-lg font-bold text-primary border-b pb-2 mb-4">3. Location & Origin</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium">Country</label>
            <input name="country" defaultValue="Uganda" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">District</label>
            <input name="district" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Subcounty / Town Council</label>
            <input name="subcounty" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Parish</label>
            <input name="parish" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Village</label>
            <input name="village" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">LC1 Chairperson Name</label>
            <input name="lc1Name" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">LC1 Contact</label>
            <input name="lc1Contact" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
      </div>

      {/* SECTION 4: HEALTH */}
      <div>
        <h2 className="text-lg font-bold text-primary border-b pb-2 mb-4">4. Health & Special Needs</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm font-medium">Known Sickness / Chronic Illness</label>
            <input name="sickness" placeholder="e.g. Asthma, Sickle Cell" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Allergies</label>
            <input name="allergies" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Special Needs / Disability</label>
            <input name="specialNeeds" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Blood Group</label>
            <input name="bloodGroup" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Emergency Contact Name</label>
            <input name="emergencyName" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Emergency Contact Phone</label>
            <input name="emergencyPhone" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
      </div>

      {/* SECTION 5: PARENTS */}
      <div>
        <h2 className="text-lg font-bold text-primary border-b pb-2 mb-4">5. Parent / Guardian Details</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm font-medium">Father&apos;s Full Name</label>
            <input name="fatherName" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Father&apos;s Phone</label>
            <input name="fatherPhone" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Father&apos;s Occupation</label>
            <input name="fatherOccupation" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Mother&apos;s Full Name</label>
            <input name="motherName" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Mother&apos;s Phone</label>
            <input name="motherPhone" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Mother&apos;s Occupation</label>
            <input name="motherOccupation" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
      </div>

      {/* SECTION 6: ACADEMIC BACKGROUND */}
      <div>
        <h2 className="text-lg font-bold text-primary border-b pb-2 mb-4">6. Academic Background</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium">Previous School Attended</label>
            <input name="previousSchool" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Last Class Completed</label>
            <input name="lastClass" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Reason for Transfer</label>
            <input name="reasonForTransfer" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
      </div>

      {state?.error && <p className="text-sm text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
      
      <div className="pt-4 border-t">
        <button type="submit" className="w-full sm:w-auto rounded bg-primary px-8 py-3 text-sm font-semibold text-white hover:bg-primary-dark shadow-md">
          Save Learner Record
        </button>
      </div>
    </form>
  );
}