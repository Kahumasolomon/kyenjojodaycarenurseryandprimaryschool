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

      {/* ID CARD DESIGN - Using strict Table Layout to prevent text cut-off */}
      <div 
        id="id-card-element"
        className="bg-white shadow-2xl overflow-hidden relative"
        style={{ width: '340px', height: '214px', borderRadius: '12px', border: '1px solid #e5e7eb' }}
      >
        <table className="w-full h-full border-collapse">
          <tbody>
            {/* Header */}
            <tr>
              <td colSpan={2} className="bg-primary text-white p-2">
                <div className="flex items-center gap-2">
                  <div className="bg-white rounded-full p-0.5 flex items-center justify-center shrink-0" style={{ width: '36px', height: '36px' }}>
                    <img src="/logo.png" alt="Logo" className="w-full h-full object-contain rounded-full" crossOrigin="anonymous" />
                  </div>
                  <div className="leading-tight">
                    <h1 className="text-[10px] font-bold uppercase tracking-wide">Kyenjojo Daycare & Nursery</h1>
                    <p className="text-[7px] text-accent-light">Education is an investment</p>
                  </div>
                </div>
              </td>
            </tr>
            {/* Body */}
            <tr>
              <td className="p-2 align-top" style={{ width: '80px' }}>
                <div className="bg-gray-100 border border-gray-200 rounded-lg overflow-hidden" style={{ width: '70px', height: '85px' }}>
                  {learner.photoUrl ? (
                    <img src={learner.photoUrl} alt="Photo" className="w-full h-full object-cover object-top" crossOrigin="anonymous" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[7px] text-gray-400 text-center p-1">No Photo</div>
                  )}
                </div>
              </td>
              <td className="p-2 align-top">
                <div className="flex flex-col h-full justify-center">
                  <h2 className="text-[11px] font-bold text-gray-900 leading-tight uppercase break-words line-clamp-2">
                    {learner.firstName} {learner.lastName}
                  </h2>
                  <div className="text-[8px] text-gray-600 mt-1 space-y-0.5">
                    <p><strong>Adm No:</strong> {learner.admissionNo}</p>
                    <p><strong>Class:</strong> {learner.classLevel} {learner.stream || ""}</p>
                    <p><strong>Status:</strong> {learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}</p>
                  </div>
                </div>
              </td>
              <td className="p-2 align-middle text-center" style={{ width: '80px' }}>
                <img src={qrDataUrl} alt="QR" className="w-[65px] h-[65px] mx-auto" crossOrigin="anonymous" />
                <p className="text-[6px] text-gray-500 mt-1">Scan to Verify</p>
              </td>
            </tr>
            {/* Footer */}
            <tr>
              <td colSpan={3} className="bg-gray-50 border-t border-gray-200 p-2 align-bottom">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[7px] text-gray-600 font-semibold">Contact Us:</p>
                    <p className="text-[6.5px] text-gray-500">0783763036 / 0780448005</p>
                    <p className="text-[6.5px] text-gray-500">info@kyenjojodaycare.online</p>
                  </div>
                  <p className="text-[6px] text-gray-400 font-bold">LC-2026</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <p className="mt-6 text-sm text-gray-500 text-center max-w-xs">
        Click the Download button above to save this card as a high-quality PDF ready for printing.
      </p>
    </main>
  );
}