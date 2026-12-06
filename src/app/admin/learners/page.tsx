import { requireAdmin } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import PrintButton from "@/components/PrintButton";

export default async function PrintBlankFormPage() {
  await requireAdmin();
  const settings = await getPublicSettings();

  return (
    <main className="min-h-screen bg-gray-100 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-4xl px-4 mb-4 flex justify-between items-center print:hidden">
        <h1 className="text-xl font-bold text-primary">Printable Admission Form</h1>
        <div className="flex gap-2">
          <a href="/admin/learners" className="rounded bg-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-400">
            Back
          </a>
          <PrintButton />
        </div>
      </div>

      <div className="mx-auto max-w-4xl bg-white p-10 shadow-lg print:shadow-none print:p-0 print:max-w-none text-sm">
        
        {/* HEADER */}
        <div className="flex items-center justify-between border-b-4 border-primary pb-4 mb-6">
          <img src="/logo.png" alt="Logo" className="h-24 w-auto object-contain" />
          <div className="text-center flex-1">
            <h1 className="text-3xl font-serif font-bold text-primary uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
            <p className="text-xs text-gray-600 mt-1">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
            <p className="text-sm font-semibold text-accent-dark italic mt-1">&quot;Education is an investment&quot;</p>
            <h2 className="mt-3 text-lg font-bold border border-gray-400 inline-block px-4 py-1">LEARNER ADMISSION FORM</h2>
          </div>
          <div className="w-24 h-28 border-2 border-dashed border-gray-300 flex items-center justify-center text-center text-xs text-gray-400 print:border-gray-400">
            Affix Passport<br/>Photo Here
          </div>
        </div>

        {/* SECTION 1: BIO */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2">1. LEARNER BIO DATA</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 font-semibold">Admission No:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Class:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">First Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Middle Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Last Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Date of Birth:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Sex:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Nationality:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Religion:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Bus Route:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 2: LOCATION */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2">2. LOCATION & ORIGIN</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 font-semibold">District:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Subcounty:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Parish:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Village:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">LC1 Chairperson:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">LC1 Contact:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 3: HEALTH */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2">3. HEALTH & SPECIAL NEEDS</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 font-semibold">Known Sickness:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Allergies:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Special Needs:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Blood Group:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Emergency Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Emergency Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 4: PARENTS */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2">4. PARENT / GUARDIAN DETAILS</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 font-semibold">Father&apos;s Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Father&apos;s Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Father&apos;s Job:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Mother&apos;s Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Mother&apos;s Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Mother&apos;s Job:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 5: ACADEMIC */}
        <div className="mb-8">
          <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2">5. ACADEMIC BACKGROUND</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 font-semibold">Previous School:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 font-semibold">Last Class:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="col-span-2 flex items-end"><span className="w-32 font-semibold">Reason for Transfer:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SIGNATURES */}
        <div className="mt-12 flex justify-between items-end pt-8">
          <div className="text-center">
            <div className="w-56 border-t border-gray-500 mb-1"></div>
            <p className="font-semibold text-gray-700 text-xs">Parent / Guardian Signature</p>
          </div>
          <div className="text-center">
            <div className="w-56 border-t border-gray-500 mb-1"></div>
            <p className="font-semibold text-gray-700 text-xs">Head Teacher&apos;s Signature & Stamp</p>
          </div>
        </div>

      </div>
    </main>
  );
}