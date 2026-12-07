import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { generateQRCode } from "@/lib/qr";
import Link from "next/link";
import IDCardDownloader from "@/components/admin/IDCardDownloader";

export default async function LearnerIDCardPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  
  const learner = await prisma.learnerProfile.findUnique({ where: { id: params.id } });
  if (!learner) notFound();

  const qrDataUrl = await generateQRCode(learner.qrToken);

  return (
    <main className="min-h-screen bg-gray-100 py-10 flex flex-col items-center">
      
      <div className="w-full max-w-md px-4 mb-6 flex justify-between items-center">
        <Link href="/admin/learners" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back to Learners
        </Link>
        <IDCardDownloader 
          learnerName={`${learner.firstName}_${learner.lastName}`} 
        />
      </div>

      {/* ID CARD DESIGN - Preview on Screen */}
      <div 
        id="id-card-element"
        className="bg-white shadow-2xl overflow-hidden relative"
        style={{ 
          width: '340px', 
          height: '214px', 
          borderRadius: '12px',
          border: '1px solid #e5e7eb'
        }}
      >
        
        {/* Top Header */}
        <div className="bg-primary text-white h-[55px] flex items-center px-3 gap-3">
          <div className="bg-white p-1 rounded-full shrink-0">
             <img src="/logo.png" alt="Logo" className="h-9 w-9 object-contain" crossOrigin="anonymous" />
          </div>
          <div className="leading-tight">
            <h1 className="text-[11px] font-bold uppercase tracking-wide">Kyenjojo Daycare & Nursery</h1>
            <p className="text-[7px] text-accent-light">Education is an investment</p>
          </div>
        </div>

        {/* Body */}
        <div className="flex p-3 gap-3 h-[125px]">
          
          {/* Photo */}
          <div className="w-[70px] h-[90px] bg-gray-100 border border-gray-300 rounded overflow-hidden shrink-0">
            {learner.photoUrl ? (
              <img src={learner.photoUrl} alt="Photo" className="w-full h-full object-cover" crossOrigin="anonymous" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-400 text-center">No Photo</div>
            )}
          </div>
          
          {/* Details */}
          <div className="flex-1 flex flex-col justify-center">
            <h2 className="text-[14px] font-bold text-gray-900 leading-tight uppercase line-clamp-2">
              {learner.firstName} {learner.lastName}
            </h2>
            <p className="text-[9px] text-gray-600 mt-1">
              <strong>Adm No:</strong> {learner.admissionNo}
            </p>
            <p className="text-[9px] text-gray-600">
              <strong>Class:</strong> {learner.classLevel} {learner.stream}
            </p>
            <p className="text-[9px] text-gray-600">
              <strong>Status:</strong> {learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}
            </p>
          </div>

          {/* Big QR Code */}
          <div className="w-[70px] flex flex-col items-center justify-center shrink-0">
             <img src={qrDataUrl} alt="QR" className="w-[65px] h-[65px]" crossOrigin="anonymous" />
             <p className="text-[6px] text-gray-500 text-center mt-1">Scan to Verify</p>
          </div>
        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 w-full bg-gray-50 h-[30px] flex items-center justify-between px-3 border-t border-gray-200">
          <p className="text-[6px] text-gray-500 leading-tight">
            This card is property of the school.<br/>If found, please return to the office.
          </p>
          <p className="text-[6px] text-gray-400 font-bold">LC-2026</p>
        </div>
      </div>
      
      <p className="mt-6 text-sm text-gray-500 text-center max-w-xs">
        Click the Download button above to save this card as a high-quality PDF ready for printing.
      </p>
    </main>
  );
}