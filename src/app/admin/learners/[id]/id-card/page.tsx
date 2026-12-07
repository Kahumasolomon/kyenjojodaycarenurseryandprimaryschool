import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import { generateQRCode } from "@/lib/qr";
import Link from "next/link";
import PrintButton from "@/components/PrintButton";

export default async function LearnerIDCardPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  
  const learner = await prisma.learnerProfile.findUnique({ where: { id: params.id } });
  if (!learner) notFound();

  const settings = await getPublicSettings();
  const qrDataUrl = await generateQRCode(learner.qrToken);

  return (
    <main className="min-h-screen bg-gray-100 py-10 flex flex-col items-center print:bg-white print:py-0">
      
      {/* HIDE ON PRINT */}
      <div className="w-full max-w-md px-4 mb-6 flex justify-between items-center print:hidden">
        <Link href="/admin/learners" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back to Learners
        </Link>
        <PrintButton />
      </div>

      {/* ID CARD - Standard Business Card Size (85.6mm x 54mm) */}
      <div className="bg-white shadow-2xl print:shadow-none print:border-none overflow-hidden relative"
           style={{ width: '85.6mm', height: '54mm', borderRadius: '3mm', border: '1px solid #e5e7eb' }}>
        
        {/* Top Header */}
        <div className="bg-primary text-white h-[14mm] flex items-center px-2 gap-2">
          <div className="bg-white p-0.5 rounded-full shrink-0">
             <img src="/logo.png" alt="Logo" className="h-8 w-8 object-contain" />
          </div>
          <div className="leading-tight">
            <h1 className="text-[9px] font-bold uppercase tracking-wide">Kyenjojo Daycare & Nursery</h1>
            <p className="text-[6px] text-accent-light">Education is an investment</p>
          </div>
        </div>

        {/* Body */}
        <div className="flex p-2 gap-2 h-[34mm]">
          {/* Photo */}
          <div className="w-[20mm] h-[26mm] bg-gray-100 border border-gray-300 rounded overflow-hidden shrink-0">
            {learner.photoUrl ? (
              <img src={learner.photoUrl} alt="Photo" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[6px] text-gray-400 text-center">No Photo</div>
            )}
          </div>
          
          {/* Details */}
          <div className="flex-1 flex flex-col justify-center">
            <h2 className="text-[12px] font-bold text-gray-900 leading-tight uppercase line-clamp-2">
              {learner.firstName} {learner.lastName}
            </h2>
            <p className="text-[8px] text-gray-600 mt-1">
              <strong>Adm No:</strong> {learner.admissionNo}
            </p>
            <p className="text-[8px] text-gray-600">
              <strong>Class:</strong> {learner.classLevel} {learner.stream}
            </p>
            <p className="text-[8px] text-gray-600">
              <strong>Status:</strong> {learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}
            </p>
          </div>
        </div>

        {/* Footer with QR */}
        <div className="absolute bottom-0 left-0 w-full bg-gray-50 h-[6mm] flex items-center justify-between px-2 border-t border-gray-200">
          <p className="text-[5px] text-gray-500 w-[40mm] leading-tight">
            If found, please return to the school office.
          </p>
          <img src={qrDataUrl} alt="QR" className="h-[5mm] w-[5mm]" />
        </div>
      </div>
      
      <p className="mt-4 text-xs text-gray-500 print:hidden">Click Print / Save as PDF to download.</p>
    </main>
  );
}