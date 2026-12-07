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

  // The QR code now encodes a URL that directly opens the learner's admin profile when scanned.
  const qrUrl = `https://kyenjojodaycarenurseryandprimaryschool.online/admin/learners/${learner.id}/edit`;
  const qrDataUrl = await generateQRCode(qrUrl);

  return (
    <main className="min-h-screen bg-gray-100 py-10 flex flex-col items-center">
      
      <div className="w-full max-w-md px-4 mb-6 flex justify-between items-center print:hidden">
        <Link href="/admin/learners" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back to Learners
        </Link>
        <IDCardDownloader learnerName={`${learner.firstName}_${learner.lastName}`} />
      </div>

      {/* ID CARD DESIGN */}
      <div 
        id="id-card-element"
        className="bg-white shadow-2xl overflow-hidden relative"
        style={{ width: '340px', height: '214px', borderRadius: '12px', border: '1px solid #e5e7eb' }}
      >
        
        {/* Top Header with Rounded Logo */}
        <div className="bg-primary text-white h-[55px] flex items-center px-3 gap-3">
          <div className="bg-white rounded-full p-1 shrink-0 flex items-center justify-center" style={{ width: '42px', height: '42px' }}>
             <img src="/logo.png" alt="Logo" className="w-full h-full object-contain rounded-full" crossOrigin="anonymous" />
          </div>
          <div className="leading-tight">
            <h1 className="text-[10px] font-bold uppercase tracking-wide">Kyenjojo Daycare & Nursery</h1>
            <p className="text-[7px] text-accent-light">Education is an investment</p>
          </div>
        </div>

        {/* Body */}
        <div className="flex p-3 gap-3 h-[110px]">
          
          {/* Photo with Curved Edges */}
          <div className="w-[70px] h-[90px] bg-gray-100 border-2 border-gray-200 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
            {learner.photoUrl ? (
              <img src={learner.photoUrl} alt="Photo" className="w-full h-full object-cover object-top" crossOrigin="anonymous" />
            ) : (
              <div className="text-[8px] text-gray-400 text-center">No Photo</div>
            )}
          </div>
          
          {/* Details */}
          <div className="flex-1 flex flex-col justify-center">
            <h2 className="text-[13px] font-bold text-gray-900 leading-tight uppercase line-clamp-2">
              {learner.firstName} {learner.lastName}
            </h2>
            <p className="text-[8.5px] text-gray-600 mt-1"><strong>Adm No:</strong> {learner.admissionNo}</p>
            <p className="text-[8.5px] text-gray-600"><strong>Class:</strong> {learner.classLevel} {learner.stream}</p>
            <p className="text-[8.5px] text-gray-600"><strong>Status:</strong> {learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}</p>
          </div>

          {/* Big QR Code linking to learner data */}
          <div className="w-[75px] flex flex-col items-center justify-center shrink-0">
             <img src={qrDataUrl} alt="QR" className="w-[70px] h-[70px]" crossOrigin="anonymous" />
             <p className="text-[6px] text-gray-500 text-center mt-1">Scan to Verify</p>
          </div>
        </div>

        {/* Footer with Contacts */}
        <div className="absolute bottom-0 left-0 w-full bg-gray-50 h-[46px] flex items-center justify-between px-3 border-t border-gray-200">
          <div>
            <p className="text-[6.5px] text-gray-600 font-semibold">Contact Us:</p>
            <p className="text-[6px] text-gray-500">0783763036 / 0780448005</p>
            <p className="text-[6px] text-gray-500">info@kyenjojodaycare.online</p>
          </div>
          <p className="text-[6px] text-gray-400 font-bold self-end mb-1">LC-2026</p>
        </div>
      </div>
      
      <p className="mt-6 text-sm text-gray-500 text-center max-w-xs">
        Click the Download button above to save this card as a high-quality PDF ready for printing.
      </p>
    </main>
  );
}