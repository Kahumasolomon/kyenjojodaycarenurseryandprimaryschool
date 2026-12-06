import { requireAdmin } from "@/lib/session";
import PrintButton from "@/components/PrintButton";

export default async function PrintBlankFormPage() {
  await requireAdmin();

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col items-center py-8">
      
      {/* INSTRUCTION BANNER */}
      <div className="bg-white border border-blue-200 p-6 rounded-xl shadow-sm mb-6 max-w-4xl w-full mx-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-blue-900 font-bold text-lg flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Ready to Download
            </h2>
            <p className="text-blue-700 text-sm mt-1">
              Click the button below to instantly download the admission form as a clean PDF document.
              <br/>No website links, dates, or headers will be included on the document.
            </p>
          </div>
          <PrintButton />
        </div>
      </div>

      {/* THE DOCUMENT - This is what gets converted to PDF */}
      <div id="printable-form" className="bg-white p-6 sm:p-12 shadow-xl max-w-4xl w-full text-sm mx-4">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-b-4 border-primary pb-4 mb-6 text-center sm:text-left gap-4">
          <img src="/logo.png" alt="Logo" className="h-24 w-auto object-contain" />
          <div className="text-center flex-1">
            <h1 className="text-xl sm:text-3xl font-serif font-bold text-primary uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
            <p className="text-[10px] sm:text-xs text-gray-600 mt-1">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
            <p className="text-xs sm:text-sm font-semibold text-accent-dark italic mt-1">"Education is an investment"</p>
            <h2 className="mt-3 text-base sm:text-lg font-bold border border-gray-400 inline-block px-4 py-1">LEARNER ADMISSION FORM</h2>
          </div>
          <div className="w-24 h-28 border-2 border-dashed border-gray-300 flex items-center justify-center text-center text-[10px] text-gray-400">
            Affix Passport<br/>Photo Here
          </div>
        </div>

        {/* SECTION 1: BIO */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">1. LEARNER BIO DATA</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Admission No:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Class:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">First Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Middle Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Last Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Date of Birth:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Sex:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Nationality:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Religion:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Bus Route:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 2: LOCATION */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">2. LOCATION & ORIGIN</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">District:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Subcounty:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Parish:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Village:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">LC1 Chairperson:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">LC1 Contact:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 3: HEALTH */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">3. HEALTH & SPECIAL NEEDS</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Known Sickness:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Allergies:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Special Needs:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Blood Group:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Emergency Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Emergency Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 4: PARENTS */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">4. PARENT / GUARDIAN DETAILS</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Father's Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Father's Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Father's Job:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Mother's Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Mother's Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Mother's Job:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SECTION 5: ACADEMIC */}
        <div className="mb-8">
          <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">5. ACADEMIC BACKGROUND</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Previous School:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Last Class:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="sm:col-span-2 flex items-end"><span className="w-32 text-xs sm:text-sm font-semibold text-gray-700">Reason for Transfer:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>

        {/* SIGNATURES */}
        <div className="mt-12 flex flex-col sm:flex-row justify-between items-center gap-8 sm:gap-0 pt-8">
          <div className="text-center w-full sm:w-auto">
            <div className="w-full sm:w-56 border-t border-gray-500 mb-1"></div>
            <p className="font-semibold text-gray-700 text-xs">Parent / Guardian Signature</p>
          </div>
          <div className="text-center w-full sm:w-auto">
            <div className="w-full sm:w-56 border-t border-gray-500 mb-1"></div>
            <p className="font-semibold text-gray-700 text-xs">Head Teacher's Signature & Stamp</p>
          </div>
        </div>

      </div>
    </main>
  );
}